import { getCollection, type CollectionEntry } from 'astro:content'

export type Guide = CollectionEntry<'guides'>

// The five topics the hardware security guides are grouped by (the `pillar` field).
export const pillars = {
  'hardware-basics': { label: 'ハードウェアの基礎', text: 'ファームウェア・デバッグ端子・基板など、機器の中身を確かめるための基礎。' },
  assessment: { label: '診断の進め方', text: '依頼の準備、範囲の決め方、深刻度の付け方、報告書の読み方。' },
  regulation: { label: '規制と認証', text: 'EU サイバーレジリエンス法（CRA）や JC-STAR など、製品のセキュリティの要件と備え方。' },
  tools: { label: '道具と仕組み', text: '診断で使う道具と、診断の仕事を回すための仕組み。' },
  'ai-security': { label: 'Physical AI の安全', text: 'ロボット・カメラ・エッジ AI など、AI を載せた機器ならではの危うさ。' },
} as const

export type PillarKey = keyof typeof pillars
export const pillarKeys = Object.keys(pillars) as [PillarKey, ...PillarKey[]]

export const audiences = {
  maker: '作り手',
  user: '使う人',
  management: '経営・法務',
} as const
export type AudienceKey = keyof typeof audiences
export const audienceKeys = Object.keys(audiences) as [AudienceKey, ...AudienceKey[]]

export const guideHref = (guide: Guide) => `/guides/${guide.id}/`


/** Today in Japan (YYYY-MM-DD). The site is rebuilt every day just after midnight JST (.github/workflows/pages.yml). */
const todayInJapan = () => formatDate(new Date(Date.now() + 9 * 60 * 60 * 1000))

/** Scheduled: not a draft, but its publish date is still in the future. It goes live on that date. */
export const isScheduled = (guide: Guide) => !guide.data.draft && formatDate(guide.data.published) > todayInJapan()

/** Published guides, most recently updated first. Drafts and scheduled guides are included only while developing. */
export async function publishedGuides() {
  const all = await getCollection('guides', guide => import.meta.env.DEV || (!guide.data.draft && !isScheduled(guide)))
  const date = (guide: Guide) => (guide.data.updated ?? guide.data.published).getTime()
  return all.sort((a, b) => date(b) - date(a))
}

/** Up to three guides to read next: the ones the guide names, else the newest in the same topic. */
export function relatedOf(guide: Guide, all: Guide[]) {
  const others = all.filter(other => other.id !== guide.id)
  const named = guide.data.related.map(id => others.find(other => other.id === id)).filter((other): other is Guide => Boolean(other))
  return (named.length ? named : others.filter(other => other.data.pillar === guide.data.pillar)).slice(0, 3)
}

export const formatDate = (date: Date) => date.toISOString().slice(0, 10)

/** The guides in reading order, as the left column lists them: by topic, then oldest first within a topic. */
export function inNavOrder(all: Guide[]) {
  return pillarKeys.flatMap(key => all.filter(guide => guide.data.pillar === key).sort((a, b) => a.data.published.getTime() - b.data.published.getTime() || a.data.title.localeCompare(b.data.title, 'ja')))
}
