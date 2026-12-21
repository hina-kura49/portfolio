// The publishing queue for the guides (/guides/): one guide goes live each day.
//
// A guide waiting in the queue is a draft with a `queue:` number in its front matter. Every day just after
// midnight (Japan time) the publish-guide workflow runs `publish-next`, which takes the draft with the
// smallest number, removes `draft` and `queue`, and sets `published` to that day. If a guide is already
// published that day (for example one given a fixed future `published` date), nothing is taken.
//
//   npm run guides -- list              the queue in order, with the day each guide should go live
//   npm run guides -- add <id>...       put guides at the end of the queue
//   npm run guides -- add <id> --next   put a guide at the front (it goes live the next day)
//   npm run guides -- remove <id>...    take guides out of the queue (they stay drafts)
//   npm run guides -- publish-next      what the daily workflow runs
//
// <id> is the file name without .mdx.
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../src/content/guides/', import.meta.url)
const fileOf = id => new URL(`${id}.mdx`, dir)

/** Today in Japan as YYYY-MM-DD, or a day after it. */
const japanDay = (offset = 0) => new Date(Date.now() + 9 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10)

function read(id) {
  const text = readFileSync(fileOf(id), 'utf8')
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
  if (!match) throw new Error(`${id}: no front matter`)
  const [, head, body] = match
  const field = name => new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(head)?.[1]?.trim()
  return {
    id, head, body,
    title: field('title')?.replace(/^["']|["']$/g, '') ?? id,
    draft: field('draft') === 'true',
    published: field('published')?.replace(/^["']|["']$/g, '').slice(0, 10),
    queue: field('queue') === undefined ? undefined : Number(field('queue')),
  }
}

/** Sets (or, with undefined, removes) front matter fields and writes the file. */
function write(guide, changes) {
  let head = guide.head
  for (const [name, value] of Object.entries(changes)) {
    const line = new RegExp(`^${name}:.*(?:\\n|$)`, 'm')
    if (value === undefined) head = head.replace(line, '')
    else if (line.test(head)) head = head.replace(new RegExp(`^${name}:.*$`, 'm'), `${name}: ${value}`)
    else head = `${head}\n${name}: ${value}`
  }
  writeFileSync(fileOf(guide.id), `---\n${head.replace(/\n+$/, '')}\n---\n${guide.body}`)
}

const all = () => readdirSync(dir).filter(name => name.endsWith('.mdx') && !name.startsWith('_')).map(name => read(name.slice(0, -4)))
const queued = guides => guides.filter(guide => guide.draft && guide.queue !== undefined)
  .sort((a, b) => a.queue - b.queue || a.id.localeCompare(b.id))
/** Days already taken by a published guide (including fixed future dates). */
const takenDays = guides => new Set(guides.filter(guide => !guide.draft).map(guide => guide.published))

const [command, ...rest] = process.argv.slice(2)
const ids = rest.filter(arg => !arg.startsWith('--'))
const guides = all()

if (command === 'publish-next') {
  const today = japanDay()
  const taken = takenDays(guides)
  const next = queued(guides)[0]
  if (taken.has(today)) console.log(`${today}: already has a guide; nothing to publish`)
  else if (!next) console.log(`${today}: the queue is empty`)
  else {
    write(next, { draft: undefined, queue: undefined, updated: undefined, published: today })
    console.log(`${today}: published ${next.id} (${next.title})`)
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `published=${next.id}\n`)
  }
} else if (command === 'list') {
  const taken = takenDays(guides)
  // The next free day: today if nothing is out yet (the workflow has not run), else tomorrow onwards.
  let offset = 0
  const nextDay = () => { while (taken.has(japanDay(offset))) offset++; return japanDay(offset++) }
  const queue = queued(guides)
  for (const [index, guide] of queue.entries()) console.log(`${String(index + 1).padStart(3)}  ${nextDay()}  ${guide.id}  ${guide.title}`)
  const drafts = guides.filter(guide => guide.draft && guide.queue === undefined).length
  console.log(`\n公開待ち ${queue.length} 本・列に入っていない下書き ${drafts} 本・公開済み ${guides.filter(guide => !guide.draft && guide.published <= japanDay()).length} 本`)
} else if (command === 'add' || command === 'remove') {
  if (!ids.length) throw new Error(`usage: npm run guides -- ${command} <id>...`)
  const queue = queued(guides)
  // --next puts the given guides, in the given order, ahead of everything already waiting.
  let front = Math.min(1, ...queue.map(guide => guide.queue)) - ids.length
  let back = Math.max(0, ...queue.map(guide => guide.queue)) + 1
  for (const id of ids) {
    const guide = read(id)
    if (command === 'remove') { write(guide, { queue: undefined }); console.log(`removed ${id}`); continue }
    if (!guide.draft) throw new Error(`${id} is already published (or has a fixed date); set draft: true first`)
    const number = rest.includes('--next') ? front++ : back++
    write(guide, { queue: number })
    console.log(`queued ${id} as ${number}`)
  }
} else {
  console.log('usage: npm run guides -- list | add <id>... [--next] | remove <id>... | publish-next')
  process.exit(command ? 1 : 0)
}
