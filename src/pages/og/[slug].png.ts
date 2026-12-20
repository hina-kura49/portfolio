import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { APIRoute } from 'astro'
import type { CollectionEntry } from 'astro:content'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import { fields, formatDate, kinds, publishedArticles } from '../../articles'

// One share image per article (1200x630): the title on a plain card, so a link in a feed shows what the piece is.
const require = createRequire(import.meta.url)
const font = (weight: number) =>
  readFileSync(require.resolve(`@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-${weight}-normal.woff`))
const fonts = [
  { name: 'Noto Sans JP', data: font(700), weight: 700 as const, style: 'normal' as const },
  { name: 'Noto Sans JP', data: font(400), weight: 400 as const, style: 'normal' as const },
]

export async function getStaticPaths() {
  const articles = await publishedArticles()
  return articles.map(article => ({ params: { slug: article.id }, props: { article } }))
}

const el = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style, children } })

export const GET: APIRoute = async ({ props }) => {
  const { data } = props.article as CollectionEntry<'articles'>
  const kind = kinds.find(item => item.id === data.kind)?.label ?? ''
  const titleSize = data.title.length > 44 ? 50 : data.title.length > 30 ? 58 : 66
  const tree = el(
    'div',
    {
      width: 1200, height: 630, display: 'flex', background: '#ffffff', borderTop: '14px solid #1a73e8', color: '#202124', fontFamily: 'Noto Sans JP',
    },
    // Explicit sizes: padding on a 100% box pushes the content past the edge.
    el('div', {
      width: 1040, height: 488, marginLeft: 80, marginTop: 64, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    }, [
      el('div', { display: 'flex', alignItems: 'center', fontSize: 26 }, [
        el('div', { display: 'flex', padding: '6px 22px', borderRadius: 999, background: '#e8f0fe', color: '#1a73e8', fontWeight: 700 }, kind),
        el('div', { display: 'flex', marginLeft: 16, padding: '6px 22px', borderRadius: 999, background: '#f1f3f4', color: '#3c4043' }, fields[data.field]),
        el('div', { display: 'flex', marginLeft: 20, color: '#5f6368' }, formatDate(data.date)),
      ]),
      el('div', { display: 'flex', width: 1040, fontSize: titleSize, fontWeight: 700, lineHeight: 1.35, letterSpacing: '-0.01em' }, data.title),
      el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 28 }, [
        el('div', { display: 'flex', flexDirection: 'column' }, [
          el('div', { display: 'flex', fontWeight: 700 }, 'Hinata Kurashina'),
          el('div', { display: 'flex', marginTop: 4, fontSize: 22, color: '#5f6368' }, 'Software Engineer / Penetration Tester'),
        ]),
        el('div', { display: 'flex', color: '#5f6368' }, 'hkurashina.dev'),
      ]),
    ]),
  )
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts })
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
