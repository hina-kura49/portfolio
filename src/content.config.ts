import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { audienceKeys, pillarKeys } from './guides'

// One Markdown file per article, in a folder per kind under src/content/articles/. The slug becomes the URL.
const articles = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    // What kind of piece it is: the filter on the list page.
    kind: z.enum(['news', 'writeup', 'blog', 'interview', 'company', 'person', 'product']),
    // Which field it belongs to: the small tag on each row.
    field: z.enum(['security', 'development', 'business']),
    // The author's own short take, shown in a box near the top. Required before a News piece goes out.
    comment: z.string().optional(),
    summary: z.string(),
    // Company and people analyses only: the short name in the list on the left, and which group it sits in (src/company.ts).
    company: z.string().optional(),
    subject: z.enum(['person', 'listed', 'product']).default('listed'),
    // People analyses only: a portrait that may be reused, with the credit its license asks for.
    photo: z.object({ src: z.string(), by: z.string(), page: z.string().url(), license: z.string(), licenseUrl: z.string().url().optional() }).optional(),
    // The logos of the companies a piece is about, each from a page that allows reuse (the marks stay their owners').
    logos: z.array(z.object({ src: z.string(), name: z.string(), nameEn: z.string().optional(), page: z.string().url() })).default([]),
    // Drafts show up in `npm run dev` only; they are never built for the public site.
    draft: z.boolean().default(false),
    // Place in the publishing queue and the state shown in the editor (scripts/queue.mjs).
    queue: z.number().optional(),
    status: z.string().optional(),
  }),
})

// Hardware security guides (/guides/): one MDX file each in src/content/guides/. The file name is the URL.
// The parts used inside them (<Callout>, <Steps> and so on) are in src/components/guide/.
const guides = defineCollection({
  loader: glob({ pattern: '[^_]*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    published: z.coerce.date(),
    // The editor may write an empty field as '' — treat it as not set.
    updated: z.preprocess(value => (value === '' || value === null ? undefined : value), z.coerce.date().optional()),
    pillar: z.enum(pillarKeys),
    audience: z.array(z.enum(audienceKeys)).default([]),
    tags: z.array(z.string()).default([]),
    // Search phrases: not shown, only put in the structured data.
    keywords: z.array(z.string()).default([]),
    // The one-sentence "X is ..." shown at the top.
    definition: z.string().optional(),
    keyPoints: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    // Other guides to read next (file names without .mdx).
    related: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // Place in the publishing queue (smaller goes first; one goes live each day). Only for drafts.
    // See scripts/queue.mjs. `status` is the state shown in the editor, written by the same script.
    queue: z.number().optional(),
    status: z.string().optional(),
  }),
})

// English versions (src/content/en/): only the words; the date, kind, topic and queue come from the Japanese file of the same name.
const byFileName = ({ entry }: { entry: string }) => entry.split('/').pop()!.replace(/\.mdx?$/, '')
const articlesEn = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './src/content/en/articles', generateId: byFileName }),
  schema: z.object({ title: z.string(), summary: z.string(), comment: z.string().optional() }),
})
const guidesEn = defineCollection({
  loader: glob({ pattern: '[^_]*.{md,mdx}', base: './src/content/en/guides', generateId: byFileName }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    definition: z.string().optional(),
    keyPoints: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    keywords: z.array(z.string()).default([]),
  }),
})

export const collections = { articles, guides, articlesEn, guidesEn }
