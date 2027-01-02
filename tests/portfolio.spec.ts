import { expect, test } from '@playwright/test'
import { chart, chartProblems, numberIn } from '../scripts/chart-core.mjs'
import { updateStatuses } from '../scripts/sync-contributions.mjs'
import { findNew, issueFor } from '../scripts/find-contributions.mjs'

test('contribution sync updates only the status of the matching pull request', () => {
  const source = `[
  { pullRequestUrl: 'https://github.com/a/b/pull/1', title: 'One', status: 'open', date: '2026-09-24' },
  { pullRequestUrl: 'https://github.com/c/d/pull/2', title: 'Two', status: 'open', date: '2026-09-23' },
]`
  const { updated, changes } = updateStatuses(source, { 'https://github.com/c/d/pull/2': 'merged', 'https://github.com/a/b/pull/1': 'open' })
  expect(changes).toEqual([{ url: 'https://github.com/c/d/pull/2', from: 'open', to: 'merged' }])
  expect(updated).toContain("pull/1', title: 'One', status: 'open'")
  expect(updated).toContain("pull/2', title: 'Two', status: 'merged'")
})

test('contribution finder skips own, company, listed and announced pull requests', () => {
  const pull = (repository: string, number: number) => ({ repository, number, url: `https://github.com/${repository}/pull/${number}`, title: "Fix a 'quoted' bug", language: 'Rust', status: 'open', date: '2026-09-25' })
  const pulls = [pull('h-kurashina/git-trail', 1), pull('Beaulab-jp/beaulab', 2), pull('rust-lang/rust', 3), pull('tokio-rs/tokio', 4), pull('serde-rs/serde', 5)]
  const source = "pullRequestUrl: 'https://github.com/rust-lang/rust/pull/3',"
  const found = findNew(pulls, source, ['- https://github.com/tokio-rs/tokio/pull/4'])
  expect(found.map(item => item.repository)).toEqual(['serde-rs/serde'])
  const issue = issueFor(found[0])
  expect(issue.title).toBe('Open Source に追加: serde-rs/serde#5')
  expect(issue.body).toContain("title: 'Fix a \\'quoted\\' bug',")
  expect(issue.body).toContain("languages: ['Rust'],")
})

test('home: sections, language switch and tabs', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/?lang=en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Hinata Kurashina')
  await expect(page.locator('.hero-role')).toHaveText('Software Engineer / Penetration Tester')
  for (const name of ['Career', 'Open Source', 'Translate', 'Contact']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  }
  await expect(page.locator('.career li')).toHaveCount(6)
  await expect(page.locator('.tr-item')).toHaveCount(33)
  await expect(page.locator('.client-track li')).toHaveCount(32)
  await expect(page.locator('#contact a[href="mailto:h.kurashina49@gmail.com"]')).toBeVisible()
  await expect(page.locator('#open-source .info-card')).toHaveCount(7)
  await expect(page.locator('.home-nav a[aria-current="page"]')).toHaveText('Home')
  // The only internal pages are the tabs and the privacy page in the footer.
  const internal = await page.locator('a[href^="/"]').evaluateAll(links => [...new Set(links.map(link => link.getAttribute('href')))].sort())
  expect(internal.filter(href => !['/', '/products/', '/inside/', '/articles/', '/privacy/'].includes(href!))).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: test.info().outputPath('portfolio-home.png'), fullPage: true })
  await page.getByRole('button', { name: 'JA', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
  await expect(page.getByRole('link', { name: /作品を見る/ })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('link', { name: /作品を見る/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('products: big cards and the list of other projects', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/products/?lang=en')
  await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible()
  await expect(page.locator('.work')).toHaveCount(4)
  await expect(page.locator('.work:not([href])')).toHaveCount(await page.locator('.work.is-soon').count())
  expect(await page.locator('.more-card').count()).toBeGreaterThan(5)
  await expect(page.locator('.home-nav a[aria-current="page"]')).toHaveText('Products')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(errors).toEqual([])
})

test('articles: the list page renders', async ({ page }) => {
  await page.goto('/articles/')
  await expect(page.getByRole('heading', { level: 1, name: 'Articles' })).toBeVisible()
  await expect(page.locator('.home-logo')).toBeVisible()
})

test('articles: page numbers turn the page, and Back returns', async ({ page }) => {
  const titles = () => page.locator('.news-grid > li:not([hidden]) .news-card-title').allTextContents()
  await page.goto('/articles/')
  const first = await titles()
  expect(first).toHaveLength(13)
  await page.locator('.list-pager a', { hasText: /^2$/ }).click()
  await expect(page).toHaveURL(/\?page=2$/)
  await expect(page.locator('.list-pager [aria-current="page"]')).toHaveText('2')
  // All the numbers sit on one line.
  const tops = await page.locator('.list-pager > *:visible').evaluateAll(all => all.map(el => Math.round(el.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBe(1)
  const second = await titles()
  expect(second.some(title => first.includes(title))).toBe(false)
  await page.reload()
  expect(await titles()).toEqual(second)
  await page.goBack()
  expect(await titles()).toEqual(first)
  await page.locator('.news-tabs button[data-kind="writeup"]').click()
  await page.locator('.list-pager a[rel="next"]').click()
  await expect(page).toHaveURL(/\?kind=writeup&page=2$/)
  await page.goto('/articles/?page=999')
  await expect(page.locator('.list-pager a[rel="next"]')).toHaveCount(0)
  expect((await titles()).length).toBeGreaterThan(0)
})

test('guides: a kind of article, and a guide renders its parts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/guides/')
  await expect(page.locator('.news-tabs button[data-kind="guides"]')).toHaveAttribute('aria-selected', 'true')
  expect(await page.locator('.news-grid > li:not([hidden])').count()).toBeGreaterThan(0)
  await page.goto('/guides/what-is-firmware/')
  await expect(page.locator('.g-definition')).toBeVisible()
  await expect(page.locator('.read-cover')).toBeVisible()
  await expect(page.locator('.page-toc')).toBeVisible()
  await expect(page.locator('.home-nav a[aria-current="page"]')).toHaveText('Articles')
  await page.setViewportSize({ width: 900, height: 1000 })
  await expect(page.locator('.g-toc')).toBeVisible()
})

test('english: a translated guide has its own page, linked both ways for search engines', async ({ page }) => {
  await page.goto('/en/guides/what-is-firmware/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.g-definition-label')).toHaveText('In short')
  await expect(page.locator('link[rel="alternate"][hreflang="ja"]')).toHaveAttribute('href', /\/guides\/what-is-firmware\/$/)
  await page.goto('/guides/what-is-firmware/')
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en\/guides\/what-is-firmware\/$/)
})

test('articles: cards carry a cover, and an article shows its cover', async ({ page }) => {
  await page.goto('/articles/')
  expect(await page.locator('.news-grid .cover-frame img').count()).toBeGreaterThan(0)
  // Company and people analyses have no cover: they are laid out like documentation (see the test for them).
  const href = await page.locator('.news-grid li:not([data-kind="company"], [data-kind="person"]) a[href^="/articles/"]').first().getAttribute('href')
  await page.goto(href!)
  await expect(page.locator('.read-cover')).toBeVisible()
  await expect(page.locator('.read-meta')).toContainText('分')
})

test('mobile layout does not overflow', async ({ page }) => {
  for (const path of ['/?lang=en', '/products/?lang=en', '/inside/', '/articles/', '/guides/', '/guides/what-is-firmware/', '/en/articles/']) {
    await page.goto(path)
    for (const width of [390, 375, 320]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${width}`).toBe(true)
    }
  }
  await page.goto('/?lang=en')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: test.info().outputPath('portfolio-mobile.png'), fullPage: true })
})

test('company analyses read like documentation, with a search that jumps to a heading', async ({ page, request }) => {
  const index = (await (await request.get('/company-search.json')).json()).ja as { title: string; href: string }[]
  const entry = index.find(item => item.href.includes('#'))
  test.skip(!entry, 'no company analysis is published yet')
  await page.goto(entry!.href.split('#')[0])
  await expect(page.locator('.mk-nav a[aria-current="page"]')).toHaveCount(1)
  await page.locator('#mk-q').fill(entry!.title)
  await page.locator('#mk-hits a', { hasText: entry!.title }).first().click()
  await expect(page).toHaveURL(new RegExp('#'))
  await expect(page.locator('#mk-hits')).toBeHidden()
  await page.setViewportSize({ width: 360, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('charts: numbers are read from the cells of a table, and a bad block is reported', () => {
  expect(['1,305 億ドル', '1 兆 2,000 億円', '−0.3 億ドル', '$2.7 billion', '-$45.0 billion', '+114%', 'なし'].map(numberIn))
    .toEqual([1305e8, 1.2e12, -0.3e8, 2.7e9, -45e9, 114, undefined])
  const html = chart({ title: 'x', column: '2', rows: '1-2' }, ['年', '売上'], [['2024', '10 億円'], ['2025', '−5 億円'], ['四半期', '4 億円']])
  expect(html.match(/<li/g)).toHaveLength(2)
  expect(html).toContain('class="minus"')
  expect(chartProblems('```chart\ntitle: x\ncolumn: 9\n```\n\n| a | b |\n| --- | --- |\n| c | 1 |\n| d | 2 |\n')).toHaveLength(1)
})

test('inside: the products have their own list, apart from the articles, and the old address moves there', async ({ page }) => {
  await page.goto('/inside/')
  await expect(page.locator('.home-nav a[aria-current="page"]')).toHaveText('Inside')
  await expect(page.locator('.news-tabs')).toBeHidden()
  await expect(page.locator('.news-grid a[href="/inside/atlas-deep-dive/"]')).toBeVisible()
  await page.goto('/articles/')
  await expect(page.locator('.news-grid a[href*="atlas-deep-dive"]')).toHaveCount(0)
  await page.goto('/articles/atlas-deep-dive/')
  await expect(page).toHaveURL(/\/inside\/atlas-deep-dive\/$/)
  await expect(page.locator('.mk-nav a')).not.toHaveCount(0)
})
