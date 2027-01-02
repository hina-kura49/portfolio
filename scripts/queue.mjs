// The publishing queues: three guides and one article go live each day (see scripts/queue-core.mjs).
//
//   npm run queue -- list [guides|articles|products]   each queue in order, with the day each piece goes live
//   npm run queue -- add <name>...            put pieces at the end of their queue (<name> or <queue>/<name>)
//   npm run queue -- add <name> --next        put a piece at the front (it goes live the next day)
//   npm run queue -- remove <name>...         take pieces out of the queue (they stay drafts)
//   npm run queue -- publish-next             the daily workflow: publish the first of each queue (up to its per-day count)
//   npm run queue -- plan                     renumber the queues 1, 2, 3… and write `status` for the editor
//
// <name> is the file name without the extension (for articles, the slug).
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { commentIn, held, japanDay, limitOn, needsComment, plan, queues, status, waiting } from './queue-core.mjs'

const root = new URL('../', import.meta.url)

function read(queue, path) {
  const text = readFileSync(new URL(path, root), 'utf8')
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
  if (!match) throw new Error(`${path}: no front matter`)
  const [, head, body] = match
  const field = name => new RegExp(`^${name}:[ \\t]*(.*)$`, 'm').exec(head)?.[1]?.trim().replace(/^["']|["']$/g, '')
  return {
    queue, path, head, body,
    id: path.split('/').pop().replace(/\.mdx?$/, ''),
    title: field('title') ?? path,
    draft: field('draft') === 'true',
    queueNumber: field('queue') === undefined || field('queue') === '' ? undefined : Number(field('queue')),
    date: field(queues[queue].dateField)?.slice(0, 10),
    status: field('status'),
    kind: field('kind'),
    comment: commentIn(head),
  }
}

/** Sets (or, with undefined, removes) front matter fields. Returns whether the file changed. */
function write(item, changes) {
  let head = item.head
  for (const [name, value] of Object.entries(changes)) {
    const line = new RegExp(`^${name}:.*(?:\\n|$)`, 'm')
    if (value === undefined) head = head.replace(line, '')
    else if (line.test(head)) head = head.replace(new RegExp(`^${name}:.*$`, 'm'), `${name}: ${value}`)
    else head = `${head}\n${name}: ${value}`
  }
  head = head.replace(/\n+$/, '')
  if (head === item.head) return false
  writeFileSync(new URL(item.path, root), `---\n${head}\n---\n${item.body}`)
  item.head = head
  return true
}

function load(queue) {
  const { dir, ext, skip } = queues[queue]
  return readdirSync(new URL(`${dir}/`, root), { recursive: true }).map(String)
    .filter(name => name.endsWith(ext) && !(skip && name.startsWith(skip)) && !name.split('/').pop().startsWith('_'))
    .map(name => read(queue, `${dir}/${name}`))
}
const asPlanItem = item => ({ id: item.id, draft: item.draft, queue: item.queueNumber, date: item.date, blocked: held(item), noComment: needsComment(item.kind) && !item.comment })
const ordered = items => waiting(items.map(asPlanItem)).map(planned => items.find(item => item.id === planned.id))

const [command, ...rest] = process.argv.slice(2)
const names = rest.filter(arg => !arg.startsWith('--'))
const all = Object.fromEntries(Object.keys(queues).map(queue => [queue, load(queue)]))
// A name can be given as <queue>/<name> (e.g. articles/hwntools) when a guide and an article share it.
const find = given => {
  const [queue, name] = given.includes('/') ? given.split('/') : [undefined, given]
  const hits = Object.entries(all).filter(([key]) => !queue || key === queue).flatMap(([, items]) => items).filter(item => item.id === name)
  if (hits.length !== 1) throw new Error(hits.length ? `${name} is in more than one place` : `${name} was not found`)
  return hits[0]
}

/** Renumbers each queue 1, 2, 3… and writes each piece's `status` line. */
function writePlan() {
  let changed = 0
  for (const [queue, items] of Object.entries(all)) {
    const days = plan(items.map(asPlanItem), Date.now(), queue)
    ordered(items).forEach((item, index) => { item.queueNumber = index + 1 })
    for (const item of items) {
      const waits = item.draft && item.queueNumber !== undefined
      if (write(item, { queue: waits ? item.queueNumber : undefined, status: JSON.stringify(status({ ...asPlanItem(item), queue: item.queueNumber }, days.get(item.id))) })) changed++
    }
  }
  return changed
}

if (command === 'publish-next') {
  const today = japanDay()
  const published = []
  for (const [queue, items] of Object.entries(all)) {
    const limit = limitOn(queue, today)
    const room = limit - items.filter(item => !item.draft && item.date === today).length
    const next = ordered(items).filter(item => !held(item)).slice(0, Math.max(0, room))
    if (room <= 0) console.log(`${queue} ${today}: already has ${limit}; nothing to publish`)
    else if (!next.length) console.log(`${queue} ${today}: the queue is empty`)
    for (const item of next) {
      write(item, { draft: false, queue: undefined, updated: undefined, [queues[queue].dateField]: today })
      Object.assign(item, { draft: false, queueNumber: undefined, date: today })
      published.push(item.id)
      console.log(`${queue} ${today}: published ${item.id} (${item.title})`)
    }
  }
  writePlan()
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `published=${published.join(' ')}\n`)
} else if (command === 'plan') {
  console.log(`updated ${writePlan()} files`)
} else if (command === 'list') {
  for (const [queue, items] of Object.entries(all)) {
    if (names.length && !names.includes(queue)) continue
    const days = plan(items.map(asPlanItem), Date.now(), queue)
    const list = ordered(items)
    console.log(`\n# ${queues[queue].label}（公開待ち ${list.length} 本・列の外の下書き ${items.filter(item => item.draft && item.queueNumber === undefined).length} 本・公開済み ${items.filter(item => !item.draft).length} 本）`)
    for (const [index, item] of list.entries()) console.log(`${String(index + 1).padStart(3)}  ${days.get(item.id) ?? '書きかけ  '}  ${item.id}  ${item.title}`)
  }
} else if (command === 'add' || command === 'remove') {
  if (!names.length) throw new Error(`usage: npm run queue -- ${command} <name>...`)
  for (const name of names) {
    const item = find(name)
    if (command === 'remove') { item.queueNumber = undefined; write(item, { queue: undefined }); console.log(`removed ${name}`); continue }
    if (!item.draft) throw new Error(`${name} is already published; set draft: true first`)
    const numbers = all[item.queue].map(other => other.queueNumber).filter(number => number !== undefined)
    // --next puts the given pieces, in the given order, ahead of everything already waiting.
    item.queueNumber = rest.includes('--next') ? Math.min(1, ...numbers) - names.length + names.indexOf(name) : Math.max(0, ...numbers) + 1
    write(item, { queue: item.queueNumber })
  }
  writePlan()
  console.log('done; run `npm run queue -- list` to see the order')
} else {
  console.log('usage: npm run queue -- list [guides|articles|products] | add <name>... [--next] | remove <name>... | publish-next | plan')
  process.exit(command ? 1 : 0)
}
