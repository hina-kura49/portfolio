import { getCollection } from 'astro:content'

export const kinds: { id: string; label: string; labelEn?: string }[] = [
  { id: 'news', label: 'News' },
  { id: 'writeup', label: 'Writeup' },
  { id: 'blog', label: 'Blog' },
  { id: 'interview', label: 'Interview' },
  // One company per piece: how it makes money, its numbers, strengths and risks.
  { id: 'company', label: '企業大解剖', labelEn: 'Company Deep Dive' },
]

export const kindLabel = (id: string, lang: 'ja' | 'en' = 'ja') => {
  const kind = kinds.find(kind => kind.id === id)
  return (lang === 'en' && kind?.labelEn) || (kind?.label ?? '')
}

export const fields = { security: 'Security', development: 'Development', business: 'Business' } as const

/** Published articles, newest first. Drafts are included only while developing. */
export async function publishedArticles() {
  const all = await getCollection('articles', ({ data }) => import.meta.env.DEV || !data.draft)
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}
