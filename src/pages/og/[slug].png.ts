import type { APIRoute } from 'astro'
import type { CollectionEntry } from 'astro:content'
import { kinds, publishedArticles } from '../../articles'
import { cover } from '../../covers'

// One cover per article (1200x630): on top of the article, on its card in the list, and as the share image.
export async function getStaticPaths() {
  const articles = await publishedArticles()
  return articles.map(article => ({ params: { slug: article.id }, props: { article } }))
}

export const GET: APIRoute = async ({ props }) => {
  const { data } = props.article as CollectionEntry<'articles'>
  return cover({ title: data.title, label: kinds.find(item => item.id === data.kind)?.label ?? '', color: data.kind })
}
