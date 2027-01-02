import { getCollection } from 'astro:content'

export const kinds: { id: string; label: string; labelEn?: string }[] = [
  { id: 'news', label: 'News' },
  { id: 'writeup', label: 'Writeup' },
  { id: 'blog', label: 'Blog' },
  { id: 'interview', label: 'Interview' },
  // One company per piece: how it makes money, its numbers, strengths and risks.
  { id: 'company', label: '企業大解剖', labelEn: 'Company Deep Dive' },
  // One person per piece: what they did, what they got right and wrong, and how they think.
  { id: 'person', label: '人物大解剖', labelEn: 'People Deep Dive' },
  // One of the author's own products per piece. Kept apart from the articles, under /inside/.
  { id: 'product', label: 'プロダクト大解剖', labelEn: 'Product Deep Dive' },
]

export const kindLabel = (id: string, lang: 'ja' | 'en' = 'ja') => {
  const kind = kinds.find(kind => kind.id === id)
  return (lang === 'en' && kind?.labelEn) || (kind?.label ?? '')
}

/** Where a piece lives: the author's own products have a section of their own. */
export const sectionOf = (kind: string) => (kind === 'product' ? 'inside' : 'articles')
export const articlePath = (article: { id: string; data: { kind: string } }, lang: 'ja' | 'en' = 'ja') => `${lang === 'en' ? '/en' : ''}/${sectionOf(article.data.kind)}/${article.id}/`

/** Company, people and product analyses share one documentation-like layout (src/company.ts). */
export const isDeepDive = (kind: string) => kind === 'company' || kind === 'person' || kind === 'product'

export const fields = { security: 'Security', development: 'Development', business: 'Business' } as const

/** Published articles, newest first. Drafts are included only while developing. */
export async function publishedArticles() {
  const all = await getCollection('articles', ({ data }) => import.meta.env.DEV || !data.draft)
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}
