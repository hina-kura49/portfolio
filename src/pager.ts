// The page numbers under the article list, as on Google: previous, up to ten numbers around the current page, next.
// Used when the page is built and again in the browser, so both draw the same thing.

/** The first page has one large story and twelve cards; the others have twelve cards. */
export const firstPage = 13
export const perPage = 12
export const pageCount = (total: number) => Math.max(1, 1 + Math.ceil((total - firstPage) / perPage))
export const pageRange = (page: number): [number, number] =>
  page === 1 ? [0, firstPage] : [firstPage + (page - 2) * perPage, firstPage + (page - 1) * perPage]

/** `size` numbers in a row that include the current page, kept inside 1..last. */
const around = (page: number, last: number, size: number) => {
  const from = Math.max(1, Math.min(page - Math.floor(size / 2), last - size + 1))
  return Array.from({ length: Math.min(size, last) }, (_, index) => from + index)
}

/** The address of a page. `start` is the tab the path opens on, so it is left out. */
export const pageHref = (kind: string, page: number, start: string) => {
  const query = new URLSearchParams()
  if (kind !== start) query.set('kind', kind)
  if (page > 1) query.set('page', String(page))
  return query.size ? `?${query}` : './'
}

export const pagerHtml = (kind: string, page: number, last: number, start: string, en: boolean) => {
  if (last <= 1) return ''
  const link = (to: number, text: string, attrs = '') => `<a href="${pageHref(kind, to, start).replace('&', '&amp;')}" data-page="${to}"${attrs}>${text}</a>`
  const near = around(page, last, 5) // phones have room for five
  const numbers = around(page, last, 10).map(number => {
    const attrs = `${near.includes(number) ? '' : ' class="far"'} aria-label="${en ? `Page ${number}` : `${number} ページ目`}"`
    return number === page ? `<span aria-current="page"${attrs}>${number}</span>` : link(number, String(number), attrs)
  })
  return [
    page > 1 ? link(page - 1, en ? '‹ Previous' : '‹ 前へ', ' rel="prev" class="step"') : '',
    ...numbers,
    page < last ? link(page + 1, en ? 'Next ›' : '次へ ›', ' rel="next" class="step"') : '',
  ].join('')
}
