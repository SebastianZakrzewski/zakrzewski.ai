import { test, expect } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

const WITH_SOURCES_SLUG = 'publikacja-alfa'
const WITHOUT_SOURCES_SLUG = 'publikacja-gamma'
const ALFA_TITLE = 'Pierwsza publikacja wyjatekxspotlight8731'
const ALFA_BODY_SNIPPET = 'Publiczny tekst pierwszej publikacji z wyjatekxspotlight8731'
const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1200, height: 900 },
  { width: 1440, height: 900 },
] as const

test.describe('US13 · Treść w HTML', () => {
  test('AC13-P: bez JavaScriptu w HTML są tytuł, lead, treść, podpis, daty, czas, ilustracja i źródła', async ({
    page,
    request,
  }) => {
    const href = postHref(WITH_SOURCES_SLUG)
    const response = await request.get(href)
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain(ALFA_TITLE)
    expect(html).toContain('Lead pierwszej publikacji w zestawie T05.')
    expect(html).toContain(ALFA_BODY_SNIPPET)
    expect(html).toContain('Sebastian Zakrzewski')
    expect(html).toContain('Opublikowano')
    expect(html).toContain('Zaktualizowano')
    expect(html).toContain('min czytania')
    expect(html).toContain('/posts/publikacja-alfa/okladka.webp')
    expect(html).toContain('Źródła i materiały dodatkowe')
    expect(html).toContain('https://example.com/zrodlo-a')
    expect(html).toContain('Źródło testowe A')

    await page.goto(href)
    await expect(page.locator('h1')).toHaveText(ALFA_TITLE)
    await expect(page.getByTestId('article-reading-minutes')).toBeVisible()
    await expect(page.getByTestId('article-cover-frame')).toBeVisible()
    await expect(page.getByTestId('article-byline')).toContainText('Sebastian Zakrzewski')
    await expect(page.getByTestId('article-published-date')).toBeVisible()
    await expect(page.getByTestId('article-updated-date')).toBeVisible()
    const sourceLink = page.getByRole('link', { name: 'Źródło testowe A' })
    await expect(sourceLink).toHaveAttribute('href', 'https://example.com/zrodlo-a')

    const bodyParagraph = page
      .getByTestId('article-reading')
      .locator('p', { hasText: ALFA_BODY_SNIPPET })
    const marginBottom = await bodyParagraph.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).marginBottom),
    )
    expect(marginBottom).toBeGreaterThan(0)
    await expect(bodyParagraph).toHaveCSS('margin-bottom', '16px')
  })

  test('AC13-N: awaria ilustracji zachowuje rezerwację miejsca, treść i link do źródła', async ({
    page,
  }) => {
    const href = postHref(WITH_SOURCES_SLUG)
    await page.route('**/posts/publikacja-alfa/okladka.webp', (route) => route.abort('failed'))
    await page.goto(href)

    const frame = page.getByTestId('article-cover-frame')
    const box = await frame.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeGreaterThan(120)
    expect(box!.width).toBeGreaterThan(200)

    await expect(page.locator('h1')).toHaveText(ALFA_TITLE)
    await expect(page.getByText(ALFA_BODY_SNIPPET)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Źródło testowe B' })).toHaveAttribute(
      'href',
      'https://example.com/zrodlo-b',
    )
  })

  test('AC13-B: wpis bez źródeł i aktualizacji nie pokazuje pustych sekcji', async ({
    page,
    request,
  }) => {
    const href = postHref(WITHOUT_SOURCES_SLUG)
    const html = await (await request.get(href)).text()
    expect(html).not.toContain('Źródła i materiały dodatkowe')
    expect(html).not.toContain('Zaktualizowano')
    expect(html).not.toContain('data-testid="article-updated-date"')

    await page.goto(href)
    await expect(page.getByTestId('article-sources')).toHaveCount(0)
    await expect(page.getByTestId('article-updated-date')).toHaveCount(0)
    await expect(page.getByTestId('article-published-date')).toBeVisible()
  })

  test('responsywność i motywy na stronie artykułu', async ({ page, browser }) => {
    const href = postHref(WITH_SOURCES_SLUG)
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport)
      await page.goto(href)
      await expect(page.getByTestId('article-reading')).toBeVisible()
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.getByTestId('article-cover-frame')).toBeVisible()
    }

    const darkContext = await browser.newContext({
      javaScriptEnabled: true,
      viewport: { width: 1200, height: 900 },
    })
    const darkPage = await darkContext.newPage()
    await darkPage.goto(href)
    await darkPage.evaluate(() => {
      document.documentElement.dataset.theme = 'dark'
    })
    await expect(darkPage.getByTestId('article-reading')).toBeVisible()
    await expect(darkPage.locator('h1')).toHaveCSS('color', 'rgb(250, 250, 250)')
    await darkContext.close()
  })
})
