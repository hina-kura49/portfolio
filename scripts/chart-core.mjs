// Charts drawn from a table that is already in an article, so a number is never written twice.
// A fenced block right before a table turns it into a chart above that table:
//
//   ```chart
//   title: 売上の伸び
//   column: 売上          (a heading of the table, or its number counted from 1; the labels are the first column)
//   rows: 1-4             (only these rows of the table, e.g. to leave out a quarter next to full years. Default: all)
//   type: columns         (columns: upright, for years. bars: sideways, for comparing things. Default: bars)
//   ```
//
// Used when the site is built (src/charts.ts) and by scripts/check-articles.mjs.

const scales = [
  [/兆/, 1e12], [/億/, 1e8], [/万/, 1e4],
  [/trillion|T\b/i, 1e12], [/billion|bn\b|B\b/i, 1e9], [/million|M\b/i, 1e6], [/thousand|K\b/i, 1e3],
]
const scaleOf = text => scales.find(([unit]) => unit.test(text))?.[1] ?? 1

/** The number in a cell ("1 兆 2,000 億円", "−0.3 億ドル", "$2.7 billion", "+114%"), or undefined when it has none. */
export function numberIn(cell) {
  const text = cell.normalize('NFKC').replace(/(\d),(?=\d{3})/g, '$1').replace(/\s*([兆億万])\s*/g, '$1')
  const first = text.search(/\d/)
  if (first < 0) return undefined
  const negative = /[-−–▲△]\s*[$¥€£]?\s*$/.test(text.slice(0, first))
  const japanese = /^(?:\d+(?:\.\d+)?[兆億万])+/.exec(text.slice(first))
  const value = japanese
    ? [...japanese[0].matchAll(/(\d+(?:\.\d+)?)([兆億万])/g)].reduce((sum, [, n, unit]) => sum + Number(n) * scaleOf(unit), 0)
    : Number(/^\d+(?:\.\d+)?/.exec(text.slice(first))[0]) * scaleOf(/^\d+(?:\.\d+)?\s*([A-Za-z]*)/.exec(text.slice(first))[1])
  return negative ? -value : value
}

export function specOf(text) {
  const spec = Object.fromEntries(text.split('\n').map(line => /^\s*(\w+)\s*:\s*(.+?)\s*$/.exec(line)).filter(Boolean).map(([, key, value]) => [key, value]))
  if (!spec.title) throw new Error('グラフに title がありません')
  if (!spec.column) throw new Error(`グラフ「${spec.title}」に column がありません`)
  if (spec.type && !['bars', 'columns'].includes(spec.type)) throw new Error(`グラフ「${spec.title}」の type は bars か columns です`)
  if (spec.rows && !/^\d+-\d+$/.test(spec.rows)) throw new Error(`グラフ「${spec.title}」の rows は 1-4 の形で書いてください`)
  return spec
}

const escape = text => text.replace(/[&<>"]/g, mark => `&#${mark.charCodeAt(0)};`)
const percent = n => `${Math.round(n * 1000) / 10}%`

/** The chart as HTML. Throws when the column is missing or has fewer than two numbers. */
export function chart(spec, header, rows) {
  const at = /^\d+$/.test(spec.column) ? Number(spec.column) - 1 : header.findIndex(name => name.trim() === spec.column)
  if (at < 1 || at >= header.length) throw new Error(`グラフ「${spec.title}」の列「${spec.column}」が、すぐ下の表にありません`)
  const [from, to] = spec.rows?.split('-').map(Number) ?? [1, rows.length]
  const points = rows.slice(from - 1, to).map(row => ({ label: row[0].trim(), text: (row[at] ?? '').trim(), value: numberIn(row[at] ?? '') }))
  const numbers = points.map(point => point.value).filter(value => value !== undefined)
  if (numbers.length < 2) throw new Error(`グラフ「${spec.title}」の列「${spec.column}」に、数字が 2 つ以上ありません`)
  // A unit every value shares moves from the values to the title.
  const unit = text => /[^\d.,\s]*$/.exec(text.normalize('NFKC'))[0]
  const shared = points.every(point => point.value !== undefined && /^[+\-−]?[\d.,]+\s*\S+$/.test(point.text.normalize('NFKC')) && unit(point.text) === unit(points[0].text)) ? unit(points[0].text) : ''
  const short = shared && shared !== '%'
  const top = Math.max(0, ...numbers), bottom = Math.min(0, ...numbers), span = top - bottom || 1
  const zero = -bottom / span
  const items = points.map(({ label, text, value }) => {
    const size = Math.abs(value ?? 0) / span
    const start = value < 0 ? zero - size : zero
    return `<li class="${value < 0 ? 'minus' : 'plus'}" style="--start:${percent(start)};--size:${percent(size)};--end:${percent(start + size)}"><span class="chart-label">${escape(label)}</span><span class="chart-track">${value === undefined ? '' : '<i></i>'}</span><span class="chart-value">${escape(short ? text.normalize('NFKC').slice(0, -shared.length).trim() : text)}</span></li>`
  }).join('')
  return `<figure class="chart chart-${spec.type ?? 'bars'}" style="--zero:${percent(zero)}"><figcaption>${escape(spec.title)}${short ? `<small>${escape(shared)}</small>` : ''}</figcaption><ol>${items}</ol></figure>`
}

/** Every chart block in a Markdown text, drawn; used to check an article. Returns the problems found. */
export function chartProblems(markdown) {
  const problems = []
  for (const [, spec, after] of markdown.matchAll(/^```chart\n([\s\S]*?)\n```\n([\s\S]*?)(?=^```chart|(?![\s\S]))/gm)) {
    try {
      const table = /^\s*((?:\|.*\n?)+)/.exec(after)?.[1].trim().split('\n').map(line => line.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').trim()))
      const wanted = specOf(spec)
      if (!table || table.length < 4) throw new Error(`グラフ「${wanted.title}」のすぐ下に表がありません`)
      chart(wanted, table[0], table.slice(2))
    } catch (error) { problems.push(error.message) }
  }
  return problems
}
