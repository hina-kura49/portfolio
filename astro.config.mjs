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

// Served from the root of the custom domain, so there is no sub-path.
// The address people and search engines should use. Switch to www once its certificate is live.
export default defineConfig({
  site: 'https://hkurashina.dev',
  integrations: [
    react(),
    // The hardware security guides (/guides/) are MDX.
    // Links to guides that are not live yet become plain text (see the plugin).
    mdx({ rehypePlugins: [unlinkUnpublished] }),
    sitemap({ filter: page => !page.includes('/404') && !page.includes('/privacy') && !page.includes('/admin') && (hasPublishedArticles || !page.includes('/articles/')) }),
  ],
  devToolbar: { enabled: false },
})
