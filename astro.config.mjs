import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import { readdirSync, readFileSync } from 'node:fs'
import unlinkUnpublished from './src/plugins/unlink-unpublished.mjs'

// Is there at least one published article? If not, /articles/ stays out of the sitemap.
const articlesDir = new URL('./src/content/articles/', import.meta.url)
const hasPublishedArticles = readdirSync(articlesDir, { recursive: true })
  .map(String)
  .filter(name => name.endsWith('.md') && !name.split('/').pop().startsWith('_'))
  .some(name => !/^draft:\s*true/m.test(readFileSync(new URL(name, articlesDir), 'utf8')))

// The day each live page last changed, for <lastmod> in the sitemap (search engines come back sooner to pages that changed).
// Guides: `updated`, else `published`. Articles: `updated`, else `date`. English pages share the Japanese date.
// The lists (/guides/, /articles/, /inside/) and the top page take the newest date of what they show.
const frontMatter = path => readFileSync(path, 'utf8').split(/^---$/m)[1] ?? ''
const field = (head, name) => head.match(new RegExp(`^${name}:\\s*['"]?([^'"\\n]+)`, 'm'))?.[1]?.trim()
const lastmodByPath = new Map()
const dayOf = value => value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined
const addLastmod = (path, day) => { if (day && (!lastmodByPath.has(path) || lastmodByPath.get(path) < day)) lastmodByPath.set(path, day) }
const todayInJapan = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
for (const [dir, ext, dateName, base] of [['guides', '.mdx', 'published', '/guides/'], ['articles', '.md', 'date', '/articles/'], ['articles/product', '.md', 'date', '/inside/']]) {
  const root = new URL(`./src/content/${dir}/`, import.meta.url)
  for (const name of readdirSync(root, { recursive: true }).map(String)) {
    if (!name.endsWith(ext) || name.split('/').pop().startsWith('_') || (dir === 'articles' && name.startsWith('product/'))) continue
    const head = frontMatter(new URL(name, root))
    if (/^draft:\s*true\s*$/m.test(head)) continue
    const published = dayOf(field(head, dateName))
    if (!published || published > todayInJapan) continue
    const day = dayOf(field(head, 'updated')) ?? published
    const slug = field(head, 'slug') ?? name.split('/').pop().replace(ext, '')
    for (const lang of ['', '/en']) {
      addLastmod(`${lang}${base}${slug}/`, day)
      addLastmod(`${lang}${base}`, day)
      addLastmod(`${lang}/`, day)
    }
  }
}

// Served from the root of the custom domain, so there is no sub-path.
// The address people and search engines should use. Switch to www once its certificate is live.
export default defineConfig({
  site: 'https://hkurashina.dev',
  integrations: [
    react(),
    // The hardware security guides (/guides/) are MDX.
    // Links to guides that are not live yet become plain text (see the plugin).
    mdx({ rehypePlugins: [unlinkUnpublished] }),
    sitemap({
      filter: page => !page.includes('/404') && !page.includes('/privacy') && !page.includes('/admin') && (hasPublishedArticles || !page.includes('/articles/')),
      serialize: item => {
        const day = lastmodByPath.get(new URL(item.url).pathname)
        return day ? { ...item, lastmod: day } : item
      },
    }),
  ],
  // ```chart blocks are drawn by src/charts.ts; to the highlighter they are plain text.
  markdown: { shikiConfig: { langAlias: { chart: 'plaintext' } } },
  redirects: { '/articles/atlas-deep-dive/': '/inside/atlas-deep-dive/', '/en/articles/atlas-deep-dive/': '/en/inside/atlas-deep-dive/' },
  devToolbar: { enabled: false },
})
