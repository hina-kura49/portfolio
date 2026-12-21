import type { APIRoute } from 'astro'
import { kinds, publishedArticles } from '../../../articles'
import { englishArticles, type ArticleEn } from '../../../i18n'
import { cover } from '../../../covers'

// Covers for the English articles: the English title on the same picture.
export async function getStaticPaths() {
  const english = await englishArticles()
  return (await publishedArticles()).filter(article => english.has(article.id)).map(article => ({ params: { slug: article.id }, props: { kind: article.data.kind, english: english.get(article.id) } }))
}

export const GET: APIRoute = async ({ props }) => {
  const { kind, english } = props as { kind: string; english: ArticleEn }
  return cover({ title: english.data.title, label: kinds.find(item => item.id === kind)?.label ?? '', color: kind })
}
