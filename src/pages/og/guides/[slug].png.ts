import type { APIRoute } from 'astro'
import { pillars, publishedGuides, type Guide } from '../../../guides'
import { cover } from '../../../covers'

// One share image per guide (1200x630), in the colour of its topic.
export async function getStaticPaths() {
  const guides = await publishedGuides()
  return guides.map(guide => ({ params: { slug: guide.id }, props: { guide } }))
}

export const GET: APIRoute = async ({ props }) => {
  const { data } = props.guide as Guide
  return cover({ title: data.title, label: `Guides · ${pillars[data.pillar].label}`, color: data.pillar })
}
