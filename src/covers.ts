import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'

// Cover images (1200x630): the picture on top of an article, on its card in the list, and the share image.
// Made from the title when the site is built, so no piece needs a hand-made picture.
const require = createRequire(import.meta.url)
const font = (weight: number) =>
  readFileSync(require.resolve(`@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-${weight}-normal.woff`))
const fonts = [
  { name: 'Noto Sans JP', data: font(700), weight: 700 as const, style: 'normal' as const },
  { name: 'Noto Sans JP', data: font(400), weight: 400 as const, style: 'normal' as const },
]

/** One colour per kind of piece: [background, accent]. */
export const coverColors: Record<string, [string, string]> = {
  writeup: ['#0b1730', '#4f8df7'],
  blog: ['#1557c0', '#9cc2ff'],
  news: ['#0c5c52', '#6fe0c8'],
  interview: ['#4a2a8a', '#c4b0ff'],
  company: ['#7a3412', '#ffc48a'],
  person: ['#22304a', '#f2c14e'],
  product: ['#123f3a', '#7fe3c4'],
  'hardware-basics': ['#0b1730', '#4f8df7'],
  assessment: ['#123d7a', '#8fb8ff'],
  regulation: ['#0c5c52', '#6fe0c8'],
  tools: ['#3a3f4b', '#c8cdd6'],
  'ai-security': ['#4a2a8a', '#c4b0ff'],
}

const el = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style, children } })
const logo = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><polygon points="32,88 50,88 76,30 58,30" fill="#ffffff"/><rect x="72" y="70" width="18" height="18" fill="#4f8df7"/></svg>').toString('base64')}`

/**
 * Draw a cover. A title like "手法｜BSides Algiers 2k26 名前 writeup" or "X とは：…" is split at the bar (or the colon):
 * the part before it is the headline, the part after it the smaller line under it.
 */
export async function cover({ title, label, color }: { title: string; label: string; color: string }) {
  const [background, accent] = coverColors[color] ?? coverColors.blog
  // The first of: a full-width bar, a full-width colon, ' | ', ': ' (English titles).
  const marks = ['｜', '：', ' | ', ': ']
  const hit = marks.map(mark => ({ mark, at: title.indexOf(mark) })).find(({ at }) => at > 0)
  const [main, sub] = hit ? [title.slice(0, hit.at), title.slice(hit.at + hit.mark.length)] : [title, '']
  const size = main.length > 40 ? 52 : main.length > 26 ? 60 : main.length > 16 ? 70 : 84
  const tree = el('div', {
    width: 1200, height: 630, display: 'flex', position: 'relative', overflow: 'hidden', fontFamily: 'Noto Sans JP', color: '#ffffff',
    backgroundColor: background,
    backgroundImage: `radial-gradient(circle at 92% 110%, ${accent}55 0%, ${background}00 55%)`,
  }, [
    // The slash of the logo, large and faint, running off the right edge.
    el('div', { position: 'absolute', right: -40, bottom: -90, display: 'flex', width: 520, height: 620, opacity: 0.09, backgroundColor: '#ffffff', transform: 'skewX(-24deg)' }),
    el('div', { position: 'absolute', right: 70, bottom: 70, display: 'flex', width: 70, height: 70, backgroundColor: accent }),
    el('div', { position: 'absolute', left: 80, top: 64, width: 1000, height: 500, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }, [
      el('div', { display: 'flex', alignItems: 'center' }, [
        el('div', { display: 'flex', padding: '6px 20px', borderRadius: 999, border: `2px solid ${accent}`, color: accent, fontSize: 24, fontWeight: 700, letterSpacing: '0.02em' }, label),
      ]),
      el('div', { display: 'flex', flexDirection: 'column' }, [
        el('div', { display: 'flex', width: 960, fontSize: size, fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.01em' }, main),
        ...(sub ? [el('div', { display: 'flex', width: 960, marginTop: 22, fontSize: 32, color: '#ffffffb8', lineHeight: 1.4 }, sub)] : []),
      ]),
      el('div', { display: 'flex', alignItems: 'center', fontSize: 26 }, [
        { type: 'img', props: { src: logo, width: 52, height: 52, style: { marginLeft: -8 } } },
        el('div', { display: 'flex', marginLeft: 8, fontWeight: 700 }, 'Hinata Kurashina'),
        el('div', { display: 'flex', marginLeft: 18, color: '#ffffff99' }, 'hkurashina.dev'),
      ]),
    ]),
  ])
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts })
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}

/** Reading time and length, counted the same way everywhere: about 600 Japanese characters a minute. */
export function readingOf(body: string | undefined) {
  const plain = (body ?? '').replace(/```[\s\S]*?```/g, '').replace(/\]\([^)]*\)/g, ']').replace(/<[^>]+>|[#*`>|\-\[\]]/g, '').replace(/\s+/g, '')
  return { minutes: Math.max(1, Math.round(plain.length / 600)), chars: plain.length }
}
