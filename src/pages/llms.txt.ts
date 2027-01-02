// A plain-text guide to the site for AI assistants (/llms.txt).
// The fixed part is written here; products and published articles are added from the site's own data.
import type { APIRoute } from 'astro'
import { featured, moreProjects } from '../data/home'
import { articlePath, fields, formatDate, kindLabel, publishedArticles } from '../articles'
import { guideHref, pillars, publishedGuides } from '../guides'

export const GET: APIRoute = async ({ site }) => {
  const base = site!.href.replace(/\/$/, '')
  const articles = (await publishedArticles()).filter(article => !article.data.draft)
  const guides = (await publishedGuides()).filter(guide => !guide.data.draft)
  const lines = [
    '# Hinata Kurashina',
    '',
    '> Personal site of Hinata Kurashina (蔵品 日向, h.kurashina), a software engineer and penetration tester based in Tokyo, Japan. He builds web, mobile and developer tools in Rust, TypeScript and Swift, reports vulnerabilities to companies and open-source projects, and runs penetration tests as a freelancer.',
    '',
    '## Pages',
    `- [Home](${base}/): profile, vulnerability reports, penetration testing clients, career, open-source contributions, translations, contact`,
    `- [Products](${base}/products/): tools and products he builds`,
    ...(articles.length ? [`- [Articles](${base}/articles/): news, writeups, blog posts, interviews, and analyses of companies and people (mostly in Japanese)`] : []),
    `- [Inside](${base}/inside/): deep dives into the products he built`,
    ...(guides.length ? [`- [Guides](${base}/guides/): ${guides.length} guides on hardware, IoT and embedded security (in Japanese)`] : []),
    '',
    '## Products',
    ...featured.items.map(item => `- ${item.soon ? `${item.title.en} (${featured.soon.en})` : `[${item.title.en}](${item.url})`}: ${item.roles.en.join(', ')}`),
    ...moreProjects.items.map(item => `- [${item.name}](${item.url}): ${item.line.en}`),
  ]
  if (articles.length) {
    lines.push('', '## Articles')
    for (const article of articles) {
      const kind = kindLabel(article.data.kind)
      lines.push(`- [${article.data.title}](${base}${articlePath(article)}) (${kind}, ${fields[article.data.field]}, ${formatDate(article.data.date)}): ${article.data.summary}`)
    }
  }
  if (guides.length) {
    lines.push('', '## Guides (hardware security, in Japanese)')
    for (const guide of guides) lines.push(`- [${guide.data.title}](${base}${guideHref(guide)}) (${pillars[guide.data.pillar].label}): ${guide.data.description}`)
  }
  lines.push('', '## Contact', '- GitHub: https://github.com/hina-kura49', '- X: https://x.com/hkurashina49', '')
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
