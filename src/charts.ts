// Draws the ```chart blocks of an article (see scripts/chart-core.mjs) in its finished HTML, above the table they read.
import { chart, specOf } from '../scripts/chart-core.mjs'

const text = (html: string) => html.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16))).replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&')
const cells = (row: string) => [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell]) => text(cell).trim())

export const withCharts = (html: string) => html.replace(/<pre[^>]*data-language="chart"[^>]*>([\s\S]*?)<\/pre>(\s*)(<table[\s\S]*?<\/table>)?/g, (_, block: string, _space: string, table = '') => {
  try {
    const [header, ...rows] = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) => cells(row))
    return chart(specOf(text(block)), header ?? [], rows) + table
  } catch (error) {
    // A slip in one chart must not stop the site from being built: the table stays, the chart is left out.
    console.warn(`[chart] ${(error as Error).message}`)
    return table
  }
})
