// Checks every article before a build. Problems in a published article stop the build;
// the same problems in a draft are only listed, so a draft never blocks a release.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { chartProblems } from './chart-core.mjs'
import { commentIn, needsComment } from './queue-core.mjs'

const dir = new URL('../src/content/articles/', import.meta.url)
const kinds = ['news', 'writeup', 'blog', 'interview', 'company', 'person', 'product']
const fields = ['security', 'development', 'business']
const length = text => [...text].length

let failed = 0
let draftNotes = 0
// Articles live in one folder per kind (writeup/, blog/, news/, interview/, company/, person/).
const files = readdirSync(dir, { recursive: true }).map(String)
  .filter(name => name.endsWith('.md') && !name.split('/').pop().startsWith('_')).sort()
for (const name of files) {
  const text = readFileSync(new URL(name, dir), 'utf8')
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  const problems = []
  if (!match) problems.push('先頭の「---」で囲んだ欄がありません')
  const [, head = '', body = ''] = match ?? []
  const get = key => head.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2') ?? ''
  const draft = get('draft') === 'true'
  const fileSlug = name.split('/').pop().replace(/\.md$/, '')
  const folder = name.includes('/') ? name.split('/')[0] : ''
  const slug = get('slug') || fileSlug

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) problems.push(`アドレスの名前「${slug}」は、半角の英小文字・数字・ハイフンだけにしてください`)
  if (get('slug') && get('slug') !== fileSlug) problems.push(`slug「${get('slug')}」がファイル名「${fileSlug}」と違います`)
  const title = get('title')
  if (length(title) < 8 || length(title) > 60) problems.push(`題は 8〜60 字にしてください（今は ${length(title)} 字）`)
  const summary = get('summary')
  if (length(summary) < 40 || length(summary) > 160) problems.push(`要約は 40〜160 字にしてください（今は ${length(summary)} 字）`)
  if (!/^\d{4}-\d{2}-\d{2}/.test(get('date'))) problems.push('日付は 2026-12-20 の形で書いてください')
  if (folder !== get('kind')) problems.push(`種類「${get('kind')}」と、置いてあるフォルダ「${folder || '（直下）'}」が合っていません`)
  if (!kinds.includes(get('kind'))) problems.push(`種類は ${kinds.join('・')} のどれかにしてください`)
  if (!fields.includes(get('field'))) problems.push(`分野は ${fields.join('・')} のどれかにしてください`)
  if (needsComment(get('kind')) && !commentIn(head)) problems.push('著者の一言（comment）がありません。News は、自分の一言を書かないと公開できません')
  if (length(body.replace(/```[\s\S]*?```/g, '')) < 400) problems.push('本文が短すぎます（コードを除いて 400 字以上）')
  if (!/^## /m.test(body)) problems.push('本文に見出し（## ）がありません')
  if (/^# /m.test(body.replace(/```[\s\S]*?```/g, ''))) problems.push('本文に「# 」の大見出しがあります。題と重なるので「## 」から始めてください')
  if (/<!--/.test(body)) problems.push('「<!-- -->」の書きかけの印が残っています')
  if (/!\[\]\(/.test(body)) problems.push('説明（alt）の無い画像があります')

  const photo = head.match(/^photo:\n\s+src:\s*["']?([^"'\n]+)/m)?.[1]
  if (photo && !existsSync(new URL(`../public${photo}`, import.meta.url))) problems.push(`写真「${photo}」が public/ にありません`)

  for (const [, src] of head.matchAll(/^\s+-?\s*src:\s*["']?(\/images\/companies\/[^"'\n]+)/gm)) if (!existsSync(new URL(`../public${src}`, import.meta.url))) problems.push(`ロゴ「${src}」が public/ にありません`)
  problems.push(...chartProblems(body))

  if (!problems.length) continue
  if (draft) draftNotes += problems.length
  else failed += problems.length
  console.log(`${draft ? '下書き' : '公開'}  ${name}`)
  for (const problem of problems) console.log(`  - ${problem}`)
}
if (draftNotes) console.log(`\n下書きの指摘 ${draftNotes} 件（公開するまでに直してください）`)
if (failed) {
  console.error(`\n公開する記事に ${failed} 件の問題があります。直してからもう一度ビルドしてください。`)
  process.exit(1)
}
console.log('記事の点検: 公開する記事に問題はありません')
