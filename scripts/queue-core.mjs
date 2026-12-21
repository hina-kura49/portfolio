// The publishing queues, shared by the command (scripts/queue.mjs) and the dashboard (/admin/dashboard/).
//
// There are two queues, each putting out at most one piece a day: the guides (src/content/guides/)
// and the articles (src/content/articles/: writeups, blog posts, news, interviews).
// A piece waiting in a queue is a draft with a `queue:` number; the smallest number goes first.
// A day that already has a published piece in that queue is skipped.
// A waiting piece whose body still has a `<!-- … -->` note (a part left for the author to write) keeps its place
// but is passed over: it gets no day and is not published until the note is gone.

/** A day in Japan as YYYY-MM-DD: today, or `offset` days from today. */
export const japanDay = (offset = 0, now = Date.now()) => new Date(now + 9 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10)

export const queues = {
  guides: { label: 'Guides', dir: 'src/content/guides', ext: '.mdx', dateField: 'published', cms: 'guides' },
  articles: { label: '記事', dir: 'src/content/articles', ext: '.md', dateField: 'date', cms: null },
}

/** Whether a body still has a part left for the author to write. */
export const unfinished = body => /<!--/.test(body ?? '')

/** Pieces waiting in the queue, in the order they go out. Each item: { id, draft, queue, date, blocked? }. */
export const waiting = items => items.filter(item => item.draft && item.queue !== undefined)
  .sort((a, b) => a.queue - b.queue || a.id.localeCompare(b.id))

/** The day each waiting piece is expected to go live: Map(id → YYYY-MM-DD). */
export function plan(items, now = Date.now()) {
  const taken = new Set(items.filter(item => !item.draft).map(item => item.date))
  const days = new Map()
  // The daily run (00:00 in Japan) has already happened today, so the first free day is tomorrow.
  let offset = 1
  for (const item of waiting(items).filter(item => !item.blocked)) {
    while (taken.has(japanDay(offset, now))) offset++
    days.set(item.id, japanDay(offset++, now))
  }
  return days
}

/** The one-line state shown in the editor's lists. */
export function status(item, day) {
  const short = date => date.replaceAll('-', '/')
  if (!item.draft) return `🟢 公開中（${short(item.date)}）`
  if (day) return `⏳ ${short(day)} 公開予定`
  if (item.blocked && item.queue !== undefined) return '✍️ 書きかけ（書き終えると順番が来ます）'
  return '📝 下書き'
}
