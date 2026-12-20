import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

const NEWEST_SLUG = 'publikacja-gamma'

function loadSearchRecords(): Array<{
  slug: string
  title: string
  minutes: number
}> {
  const searchDir = join(process.cwd(), 'public/search')
  const file = readdirSync(searchDir).find(
    (name) => name.startsWith('index.') && name.endsWith('.json'),
  )
  expect(file).toBeTruthy()
  const payload = JSON.parse(readFileSync(join(searchDir, file!), 'utf8')) as {
    records: Array<{ slug: string; title: string; minutes: number }>
  }
  return payload.records
}

test.describe('US03 · Wspólny katalog (T05)', () => {
  test('AC03-P: pierwsza karta, artykuł i indeks zgadzają adres i czas lektury', async ({
    page,
    request,
  }) => {
    await page.goto('/artykuly')
    const firstCard = page.locator('[data-testid="article-card"]').first()
    await expect(firstCard).toHaveAttribute('data-slug', NEWEST_SLUG)
    const href = await firstCard.getAttribute('data-href')
    const minutes = await firstCard.getAttribute('data-minutes')
    expect(href).toBe(postHref(NEWEST_SLUG))
    expect(minutes).toBeTruthy()

    await page.goto(href!)
    await expect(page.locator('[data-testid="article-reading-minutes"]')).toHaveAttribute(
      'data-minutes',
      minutes!,
    )
    await expect(page.locator('article')).toHaveAttribute('data-href', href!)

    const indexRecord = loadSearchRecords().find((record) => record.slug === NEWEST_SLUG)
    expect(indexRecord).toBeTruthy()
    expect(String(indexRecord!.minutes)).toBe(minutes)

    const rss = await (await request.get('/rss.xml')).text()
    expect(rss).toContain(`${href}`)
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`${href}`)
  })

  test('AC03-N: adres wpisu zależy wyłącznie od sluga', async ({ request }) => {
    const slug = NEWEST_SLUG
    const href = postHref(slug)
    const article = await request.get(href)
    expect(article.status()).toBe(200)
    const html = await article.text()
    expect(html).toContain('data-href="/artykuly/publikacja-gamma"')
    expect(html).not.toMatch(/\/artykuly\/[^"\\s]*trzecia/i)
    const records = loadSearchRecords()
    expect(records.filter((record) => record.slug === slug)).toHaveLength(1)
  })
})
