import type { APIRoute } from 'astro'
import { publishedGuides, type PillarKey } from '../../../../guides'
import { englishGuides, pillarsEn, type GuideEn } from '../../../../i18n'
import { cover } from '../../../../covers'

// Share images for the English guides, in the colour of their topic.
export async function getStaticPaths() {
  const english = await englishGuides()
  return (await publishedGuides()).filter(guide => english.has(guide.id)).map(guide => ({ params: { slug: guide.id }, props: { pillar: guide.data.pillar, english: english.get(guide.id) } }))
}

export const GET: APIRoute = async ({ props }) => {
  const { pillar, english } = props as { pillar: PillarKey; english: GuideEn }
  return cover({ title: english.data.title, label: `Guides · ${pillarsEn[pillar].label}`, color: pillar })
}
