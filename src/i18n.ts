import { getCollection, type CollectionEntry } from 'astro:content'
import { publishedArticles } from './articles'
import { publishedGuides, type PillarKey } from './guides'

// English versions of the articles and guides live in src/content/en/, one file per piece under the same name.
// An English page exists only when the Japanese one is published and its translation is there.
export type Lang = 'ja' | 'en'
export const isEn = (pathname: string) => pathname.startsWith('/en/')

export async function englishArticles() {
  const live = new Set((await publishedArticles()).map(article => article.id))
  const all = await getCollection('articlesEn')
  return new Map(all.filter(entry => live.has(entry.id)).map(entry => [entry.id, entry]))
}
export async function englishGuides() {
  const live = new Set((await publishedGuides()).map(guide => guide.id))
  const all = await getCollection('guidesEn')
  return new Map(all.filter(entry => live.has(entry.id)).map(entry => [entry.id, entry]))
}
export type ArticleEn = CollectionEntry<'articlesEn'>
export type GuideEn = CollectionEntry<'guidesEn'>

export const pillarsEn: Record<PillarKey, { label: string; text: string }> = {
  'hardware-basics': { label: 'Hardware basics', text: 'Firmware, debug ports, boards: the basics of looking inside a device.' },
  assessment: { label: 'Running an assessment', text: 'Preparing a test, setting the scope, rating severity, reading the report.' },
  regulation: { label: 'Regulation and certification', text: 'Product security requirements such as the EU Cyber Resilience Act (CRA) and JC-STAR, and how to prepare.' },
  tools: { label: 'Tools and workflow', text: 'The tools used in assessments, and the systems that keep the work running.' },
  'ai-security': { label: 'Physical AI security', text: 'Robots, cameras and edge AI: the risks of devices that carry AI.' },
}
export const audiencesEn = { maker: 'For makers', user: 'For users', management: 'For management and legal' } as const

/** Words on the pages around the text. */
export const ui = {
  ja: {
    articlesIntro: 'セキュリティの調査、CTF の writeup、作ったものの話を書いています。',
    insideIntro: '自分で作ったプロダクトを、1 つずつ分解します。何のために作ったか、どう作ったか、どこが弱いか。',
    noArticles: 'まだ記事はありません。',
    minutes: (n: number) => `約 ${n} 分`,
    length: (chars: number) => `${chars.toLocaleString('ja-JP')} 文字`,
    more: 'ほかの記事',
    onThisPage: 'このページの内容',
    guidesToc: 'Guides の目次',
    guidesTop: 'Guides のトップ',
    newGuides: '新しいガイド',
    related: 'あわせて読みたい',
    prev: '← 前', next: '次 →',
    crumbs: 'パンくず',
    updated: ' 更新',
    count: (n: number) => `${n}`, countUnit: (_n: number) => ' 本',
    guidesIntro: (n: number) => `IoT・組込み機器・AI を載せた機器のセキュリティを、診断の現場からわかりやすく解説する記事です。ファームウェア・デバッグ端子・故障注入から、診断の進め方、EU のサイバーレジリエンス法などの規制まで、${n} 本あります。`,
    back: '← Articles', backGuides: '← Guides',
  },
  en: {
    articlesIntro: 'Security research, CTF writeups, and notes on things I built.',
    insideIntro: 'Taking my own products apart, one at a time: why I built them, how they work, and where they fall short.',
    noArticles: 'No articles in English yet.',
    minutes: (n: number) => `${n} min read`,
    length: (words: number) => `${words.toLocaleString('en-US')} words`,
    more: 'More articles',
    onThisPage: 'On this page',
    guidesToc: 'All guides',
    guidesTop: 'Guides home',
    newGuides: 'Latest guides',
    related: 'Read next',
    prev: '← Previous', next: 'Next →',
    crumbs: 'Breadcrumb',
    updated: ' updated',
    count: (n: number) => `${n}`, countUnit: (n: number) => (n === 1 ? ' guide' : ' guides'),
    guidesIntro: (n: number) => `Plain explanations of the security of IoT, embedded and AI-powered devices, from the field of hardware security assessments: firmware, debug ports and fault injection, how an assessment runs, and regulations such as the EU Cyber Resilience Act. ${n} ${n === 1 ? 'guide' : 'guides'} in English so far.`,
    back: '← Articles', backGuides: '← Guides',
  },
} as const

/** Reading time: about 600 Japanese characters, or 220 English words, a minute. */
export function readingIn(lang: Lang, body: string | undefined) {
  const text = (body ?? '').replace(/```[\s\S]*?```/g, '').replace(/\]\([^)]*\)/g, ']').replace(/<[^>]+>|[#*`>|\-\[\]]/g, '')
  if (lang === 'en') {
    const words = text.split(/\s+/).filter(Boolean).length
    return { minutes: Math.max(1, Math.round(words / 220)), size: words }
  }
  const chars = text.replace(/\s+/g, '').length
  return { minutes: Math.max(1, Math.round(chars / 600)), size: chars }
}
