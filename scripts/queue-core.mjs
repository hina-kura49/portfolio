// The publishing queues, shared by the command (scripts/queue.mjs) and the dashboard (/admin/dashboard/).
//
// There are three queues: the guides (src/content/guides/), three a day, and the articles
// (src/content/articles/: writeups, blog posts, news, interviews, company and people analyses), one a day (`perDay`);
// and the author's own products (src/content/articles/product/), one every three days (`every`).
// A piece waiting in a queue is a draft with a `queue:` number; the smallest number goes first.
// A day that already has `perDay` published pieces in that queue is full.
// A waiting piece whose body still has a `<!-- … -->` note (a part left for the author to write) keeps its place
// but is passed over: it gets no day and is not published until the note is gone.

/** A day in Japan as YYYY-MM-DD: today, or `offset` days from today. */
export const japanDay = (offset = 0, now = Date.now()) => new Date(now + 9 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10)

export const queues = {
  guides: { label: 'Guides', dir: 'src/content/guides', ext: '.mdx', dateField: 'published', cms: 'guides', perDay: 3 },
  articles: { label: '記事', dir: 'src/content/articles', ext: '.md', dateField: 'date', cms: null, perDay: 1, days: { '2026-12-26': 4 }, skip: 'product/' },
  // The author's own products (/inside/): one every three days, so the list lasts.
  products: { label: 'プロダクト', dir: 'src/content/articles/product', ext: '.md', dateField: 'date', cms: 'product', perDay: 1, every: 3 },
}

/** How many pieces of a queue may go live on a day: `days` holds the exceptions to `perDay`, `every` leaves days out. */
export const limitOn = (queue, day) => queues[queue].days?.[day] ?? (Date.parse(day) / 86400e3 % (queues[queue].every ?? 1) ? 0 : queues[queue].perDay)

/** Whether a body still has a part left for the author to write. */
export const unfinished = body => /<!--/.test(body ?? '')

/** News pieces need the author's own short comment (`comment` in the front matter) before they go out. */
export const needsComment = kind => kind === 'news'

/** The `comment` field of a front matter block, as text ('' when missing). Handles `comment: |` followed by indented lines. */
export function commentIn(head) {
  const match = /^comment:[ \t]*(.*)$/m.exec(head ?? '')
  if (!match) return ''
  const value = match[1].trim()
  if (!/^[|>][+-]?$/.test(value)) return value.replace(/^(["'])(.*)\1$/, '$2').trim()
  const rest = head.slice(match.index + match[0].length).split('\n').slice(1)
  const lines = []
  for (const line of rest) { if (line && !/^\s/.test(line)) break; lines.push(line) }
  return lines.join('\n').trim()
}

/** Whether a piece is held back: a part left to write, or a missing author comment. */
export const held = ({ kind, body, comment }) => unfinished(body) || (needsComment(kind) && !comment?.trim())

/** Pieces waiting in the queue, in the order they go out. Each item: { id, draft, queue, date, blocked? }. */
export const waiting = items => items.filter(item => item.draft && item.queue !== undefined)
  .sort((a, b) => a.queue - b.queue || a.id.localeCompare(b.id))

/** The day each waiting piece of a queue is expected to go live: Map(id → YYYY-MM-DD). */
export function plan(items, now, queue) {
  const used = new Map()
  for (const item of items.filter(item => !item.draft)) used.set(item.date, (used.get(item.date) ?? 0) + 1)
  const days = new Map()
  // The daily run (00:00 in Japan) has already happened today, so the first free day is tomorrow.
  let offset = 1
  for (const item of waiting(items).filter(item => !item.blocked)) {
    while ((used.get(japanDay(offset, now)) ?? 0) >= limitOn(queue, japanDay(offset, now))) offset++
    const day = japanDay(offset, now)
    used.set(day, (used.get(day) ?? 0) + 1)
    days.set(item.id, day)
  }
  return days
}

/** The one-line state shown in the editor's lists. */
export function status(item, day) {
  const short = date => date.replaceAll('-', '/')
  if (!item.draft) return `🟢 公開中（${short(item.date)}）`
  if (day) return `⏳ ${short(day)} 公開予定`
  if (item.noComment && item.queue !== undefined) return '✍️ 著者の一言がまだです（書くと順番が来ます）'
  if (item.blocked && item.queue !== undefined) return '✍️ 書きかけ（書き終えると順番が来ます）'
  return '📝 下書き'
}
