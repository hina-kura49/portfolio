import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

// One Markdown file per article, in a folder per kind under src/content/articles/. The slug becomes the URL.
const articles = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    // What kind of piece it is: the filter on the list page.
    kind: z.enum(['news', 'writeup', 'blog', 'interview']),
    // Which field it belongs to: the small tag on each row.
    field: z.enum(['security', 'development']),
    summary: z.string(),
    // Drafts show up in `npm run dev` only; they are never built for the public site.
    draft: z.boolean().default(false),
  }),
})

export const collections = { articles }
