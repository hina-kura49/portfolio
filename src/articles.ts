import { getCollection } from 'astro:content'

export const kinds = [
  { id: 'news', label: 'News' },
  { id: 'writeup', label: 'Writeup' },
  { id: 'blog', label: 'Blog' },
  { id: 'interview', label: 'Interview' },
] as const

export const fields = { security: 'Security', development: 'Development' } as const

/** Published articles, newest first. Drafts are included only while developing. */
export async function publishedArticles() {
  const all = await getCollection('articles', ({ data }) => import.meta.env.DEV || !data.draft)
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}
