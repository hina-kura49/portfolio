// The company and people analyses (企業大解剖・人物大解剖) read as one documentation site, and the author's own products (/inside/) as another: a list on the left, the text, headings on the right, a search on top.
import { render } from 'astro:content'
import { articlePath, isDeepDive, publishedArticles, sectionOf } from './articles'
import { englishArticles, type Lang } from './i18n'

/** The groups in the list on the left, in order. */
export const subjects = {
  person: { ja: '人物', en: 'People' },
  listed: { ja: 'テック企業', en: 'Tech companies' },
  product: { ja: '自分のプロダクト', en: 'My products' },
} as const

export const companyText = {
  ja: { site: '大解剖', nav: '記事の一覧', search: '大解剖の中を検索', none: '見つかりませんでした', contents: '目次・ほかの記事', page: 'このページ', home: '記事の一覧へ', inside: 'プロダクト大解剖', prev: '前の記事', next: '次の記事' },
  en: { site: 'Deep Dives', nav: 'All pieces', search: 'Search the deep dives', none: 'No results', contents: 'Contents and other pieces', page: 'On this page', home: 'All articles', inside: 'Inside my products', prev: 'Previous', next: 'Next' },
} as const

/** Every piece in one language, grouped in the order of the list. */
export async function companyPieces(lang: Lang) {
  const english = await englishArticles()
  const pieces = (await publishedArticles()).filter(article => isDeepDive(article.data.kind) && (lang === 'ja' || english.has(article.id)))
  return (Object.keys(subjects) as (keyof typeof subjects)[]).flatMap(subject => pieces
    .filter(article => (article.data.kind === 'product' ? 'product' : article.data.subject) === subject)
    .map(article => {
      const words = lang === 'en' ? english.get(article.id)! : article
      return { id: article.id, subject, title: words.data.title, short: article.data.company ?? words.data.title, section: sectionOf(article.data.kind), href: articlePath(article, lang), words }
    }))
}

const plain = (markdown: string) => markdown
  .replace(/^```chart\n[\s\S]*?\n```$/gm, '')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, '').replace(/^[\s>]*-\s/gm, ' ').replace(/[*`>|#]/g, ' ').replace(/\s+/g, ' ').trim()

/** What the search box looks through: one entry per heading, with the text under it. */
export async function companySearch(lang: Lang) {
  const entries = []
  for (const piece of await companyPieces(lang)) {
    const { headings } = await render(piece.words)
    const [intro, ...sections] = (piece.words.body ?? '').split(/^#{2,3} .*$/m)
    const heads = headings.filter(heading => heading.depth === 2 || heading.depth === 3)
    entries.push({ section: piece.section, page: piece.short, title: piece.title, href: piece.href, text: plain(`${piece.words.data.summary} ${intro}`) })
    sections.forEach((text, index) => heads[index] && entries.push({ section: piece.section, page: piece.short, title: heads[index].text, href: `${piece.href}#${heads[index].slug}`, text: plain(text) }))
  }
  return entries
}
