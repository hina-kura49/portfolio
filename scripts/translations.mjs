// Which pieces need their English version written or brought up to date.
//
//   npm run translations              list the pieces whose Japanese text is newer than the English one (or has none)
//   npm run translations -- done <kind>/<name>...   record that the English now matches the Japanese (articles/<slug> or guides/<name>)
//
// src/content/en/synced.json keeps, for each piece, a hash of the Japanese text the English was made from and the commit
// it was read at, so `git diff <commit> -- <file>` shows what has changed since. Only the words count: dates, the queue,
// the draft switch and the state written by scripts/queue.mjs do not. A piece with a <!-- --> note is still being written.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { unfinished } from './queue-core.mjs'

const root = new URL('../', import.meta.url)
const store = new URL('src/content/en/synced.json', root)
const synced = existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : {}
const notWords = ['draft', 'queue', 'status', 'date', 'published', 'updated', 'kind', 'field', 'slug', 'pillar', 'audience', 'tags', 'related', 'company', 'subject', 'photo', 'logos']

const pieces = ['articles', 'guides'].flatMap(kind => readdirSync(new URL(`src/content/${kind}/`, root), { recursive: true }).map(String)
  .filter(name => /\.mdx?$/.test(name) && !name.split('/').pop().startsWith('_'))
  .map(name => {
    const path = `src/content/${kind}/${name}`
    const file = name.split('/').pop()
    const [, head, body] = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(readFileSync(new URL(path, root), 'utf8')) ?? [null, '', '']
    // Front matter split into top-level fields, each with its indented lines, minus the ones that are not words.
    const words = head.split(/\n(?=\S)/).filter(part => !notWords.includes(part.split(':')[0])).sort().join('\n')
    return {
      id: `${kind}/${file.replace(/\.mdx?$/, '')}`, path, en: `src/content/en/${kind}/${file}`,
      draft: /^draft:\s*true\s*$/m.test(head), writing: unfinished(body),
      hash: createHash('sha256').update(`${words}\n---\n${body.trim()}`).digest('hex').slice(0, 16),
    }
  })).sort((a, b) => a.id.localeCompare(b.id))

const [command = 'list', ...names] = process.argv.slice(2)
if (command === 'done') {
  const commit = execFileSync('git', ['rev-parse', '--short=10', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  for (const name of names) {
    const piece = pieces.find(item => item.id === name)
    if (!piece) throw new Error(`${name}: no such piece (use articles/<slug> or guides/<name>)`)
    if (!existsSync(new URL(piece.en, root))) throw new Error(`${name}: ${piece.en} does not exist yet`)
    synced[name] = { hash: piece.hash, commit }
  }
  const live = Object.entries(synced).filter(([id]) => pieces.some(piece => piece.id === id)).sort(([a], [b]) => a.localeCompare(b))
  writeFileSync(store, `{\n${live.map(([id, value]) => `  ${JSON.stringify(id)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`)
  console.log(`${names.length} 件を記録しました`)
} else if (command === 'list') {
  const due = pieces.filter(piece => !piece.writing && (!existsSync(new URL(piece.en, root)) || synced[piece.id]?.hash !== piece.hash))
  for (const piece of due) {
    const missing = !existsSync(new URL(piece.en, root))
    const from = synced[piece.id]?.commit
    console.log(`${missing ? '英語なし' : '日本語が変わった'}  ${piece.id}${piece.draft ? '（下書き）' : ''}\n  ${piece.path} → ${piece.en}${!missing && from ? `\n  git diff ${from} -- ${piece.path}` : ''}`)
  }
  console.log(due.length ? `\n翻訳が要る記事 ${due.length} 本` : '翻訳が要る記事はありません')
} else throw new Error(`unknown command: ${command}`)
