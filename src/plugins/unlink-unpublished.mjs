// Turns links to guides that are not live yet into plain text, so a published page never points at a 404.
// The site is rebuilt every day just after midnight JST, so a link comes back on the day its target goes live.
// While developing (astro dev), every guide is shown, so links are kept as they are.
import { readdirSync, readFileSync } from 'node:fs'

const guidesDir = new URL('../content/guides/', import.meta.url)

/** Today in Japan (YYYY-MM-DD), the same rule as src/guides.ts. */
const todayInJapan = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** Slugs of the guides that are live today: not a draft, and the publish date has come. */
function liveGuideSlugs() {
  const today = todayInJapan()
  const live = new Set()
  for (const name of readdirSync(guidesDir)) {
    if (!name.endsWith('.mdx') || name.startsWith('_')) continue
    const head = readFileSync(new URL(name, guidesDir), 'utf8').split(/^---$/m)[1] ?? ''
    const draft = /^draft:\s*true\s*$/m.test(head)
    const published = head.match(/^published:\s*['"]?(\d{4}-\d{2}-\d{2})/m)?.[1]
    if (!draft && published && published <= today) live.add(name.replace(/\.mdx$/, ''))
  }
  return live
}

const guideLink = /^(?:https:\/\/hkurashina\.dev)?(?:\/en)?\/guides\/([^/#?]+)\/?(?:[#?].*)?$/

export default function unlinkUnpublished() {
  if (process.env.NODE_ENV !== 'production') return () => {}
  const live = liveGuideSlugs()
  const walk = node => {
    if (!node.children) return
    node.children = node.children.flatMap(child => {
      walk(child)
      const slug = child.type === 'element' && child.tagName === 'a' && String(child.properties?.href ?? '').match(guideLink)?.[1]
      return slug && !live.has(slug) ? child.children : [child]
    })
  }
  return tree => walk(tree)
}
