import { expect, test, type Page } from '@playwright/test'
import { DRAFT_MARKER } from '../src/features/content/synthetic-markers.ts'

const DRAFT_SLUG = 'testowy-szkic'
const DRAFT_ARTICLE_PATH = `/artykuly/${DRAFT_SLUG}`
const desktop = { width: 1200, height: 900 }
const phone = { width: 390, height: 820 }
const SECTION_FOUR_ID = 'sekcja-4'

function assertNoDraftLeak(text: string, context: string): void {
  expect(text.includes(DRAFT_MARKER), `${context}: marker`).toBe(false)
  expect(text.includes(DRAFT_SLUG), `${context}: slug`).toBe(false)
}

async function expectHeadingClearOfStickyHeader(page: Page, headingId: string): Promise<void> {
  const header = page.getByRole('banner')
  const heading = page.locator(`#${headingId}`)
  await expect(header).toBeVisible()
  await expect(heading).toBeVisible()
  await expect
    .poll(
      async () => {
        const headerBox = await header.boundingBox()
        const headingBox = await heading.boundingBox()
        if (!headerBox || !headingBox) return false
        return headingBox.y >= headerBox.y + headerBox.height - 1
      },
      { timeout: 15_000 },
    )
    .toBe(true)
  const headerBox = await header.boundingBox()
  const headingBox = await heading.boundingBox()
  expect(headerBox).not.toBeNull()
  expect(headingBox).not.toBeNull()
  expect(headingBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1)
}

test.describe('US17 · Stopka, prywatność i 404 (T07)', () => {
  test.describe('AC17-P', () => {
    test.use({ javaScriptEnabled: true })

    test('RSS, polityka, fokus sekcji i powrót na górę', async ({ page, request }) => {
      const rss = await request.get('/rss.xml')
      expect(rss.status()).toBe(200)
      expect(rss.headers()['content-type'] ?? '').toMatch(/xml/)
      expect(await rss.text()).toContain('<rss')

      await page.setViewportSize(desktop)
      await page.goto('/polityka-prywatnosci')
      await expect(
        page.getByRole('heading', { level: 1, name: 'Polityka prywatności' }),
      ).toBeVisible()

      const footer = page.getByTestId('site-footer')
      await expect(footer.getByRole('link', { name: 'RSS' })).toHaveAttribute('href', '/rss.xml')
      await expect(footer.getByRole('link', { name: 'Polityka prywatności' })).toBeVisible()
      await expect(footer.getByRole('link', { name: 'Kontakt' })).toHaveAttribute(
        'href',
        '/o-mnie#kontakt',
      )

      await page
        .getByRole('navigation', { name: 'Spis treści polityki prywatności' })
        .getByRole('link', { name: '4. RSS i trwałe adresy' })
        .click()
      await expect(page.locator(`#${SECTION_FOUR_ID}`)).toBeFocused()
      await expectHeadingClearOfStickyHeader(page, SECTION_FOUR_ID)

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await footer.getByRole('link', { name: 'Wróć na górę' }).click()
      await expect(page.locator('#tresc')).toBeFocused()
      expect(await page.evaluate(() => window.scrollY)).toBeLessThan(8)
    })
  })

  test.describe('AC17-N', () => {
    test('nieznany adres i szkic zwracają 404 bez wycieku i z linkami wyjścia', async ({
      page,
      request,
    }) => {
      for (const path of ['/absolutnie-nieistniejacy-url', DRAFT_ARTICLE_PATH] as const) {
        const response = await request.get(path)
        expect(response.status(), path).toBe(404)
        expect(response.url()).toContain(path)
        const html = await response.text()
        assertNoDraftLeak(html, path)
        expect(html).toContain('href="/"')
        expect(html).toContain('href="/artykuly"')
        expect(html).toContain('Wróć na stronę główną')
        expect(html).toContain('Przeglądaj artykuły')
      }

      await page.goto(DRAFT_ARTICLE_PATH)
      await expect(page).toHaveURL(DRAFT_ARTICLE_PATH)
      expect(await page.title()).toMatch(/nie znaleziono/i)
      await expect(page.getByRole('link', { name: 'Wróć na stronę główną' })).toHaveAttribute(
        'href',
        '/',
      )
      await expect(page.getByRole('link', { name: 'Przeglądaj artykuły' })).toHaveAttribute(
        'href',
        '/artykuly',
      )
      assertNoDraftLeak(await page.content(), 'draft page dom')
    })
  })

  test.describe('privacy hash pod sticky header', () => {
    test.describe('JavaScript włączony', () => {
      test.use({ javaScriptEnabled: true })

      test('desktop 1200px', async ({ page }) => {
        await page.setViewportSize(desktop)
        await page.goto('/polityka-prywatnosci')
        await page
          .getByRole('navigation', { name: 'Spis treści polityki prywatności' })
          .getByRole('link', { name: '4. RSS i trwałe adresy' })
          .click()
        await expectHeadingClearOfStickyHeader(page, SECTION_FOUR_ID)
      })

      test('telefon 390px', async ({ page }) => {
        await page.setViewportSize(phone)
        await page.goto('/polityka-prywatnosci')
        await page
          .getByRole('navigation', { name: 'Spis treści polityki prywatności' })
          .getByRole('link', { name: '4. RSS i trwałe adresy' })
          .click()
        await expectHeadingClearOfStickyHeader(page, SECTION_FOUR_ID)
      })
    })

    test.describe('JavaScript wyłączony', () => {
      test('desktop 1200px', async ({ browser }) => {
        const context = await browser.newContext({
          javaScriptEnabled: false,
          viewport: desktop,
        })
        const page = await context.newPage()
        await page.goto(`/polityka-prywatnosci#${SECTION_FOUR_ID}`, { waitUntil: 'networkidle' })
        await expectHeadingClearOfStickyHeader(page, SECTION_FOUR_ID)
        await context.close()
      })

      test('telefon 390px', async ({ browser }) => {
        const context = await browser.newContext({
          javaScriptEnabled: false,
          viewport: phone,
        })
        const page = await context.newPage()
        await page.goto(`/polityka-prywatnosci#${SECTION_FOUR_ID}`, { waitUntil: 'networkidle' })
        await expectHeadingClearOfStickyHeader(page, SECTION_FOUR_ID)
        await context.close()
      })
    })
  })

  test.describe('AC17-B', () => {
    test.use({ javaScriptEnabled: true })

    test('spis polityki i stopka na telefonie', async ({ page }) => {
      await page.setViewportSize(desktop)
      await page.goto('/polityka-prywatnosci')
      await expect(
        page.getByRole('navigation', { name: 'Spis treści polityki prywatności' }),
      ).toBeVisible()

      await page.setViewportSize(phone)
      await page.goto('/polityka-prywatnosci')
      const toc = page.locator('details').filter({ hasText: 'Spis treści' })
      await expect(toc).toBeVisible()
      await expect(toc).toHaveAttribute('open', '')
      await toc.locator('summary').click()
      await expect(toc).not.toHaveAttribute('open', '')
      await toc.locator('summary').click()
      await expect(toc).toHaveAttribute('open', '')
      for (let index = 1; index <= 6; index += 1) {
        await expect(page.getByRole('link', { name: new RegExp(`^${index}\\.\\s`) })).toBeVisible()
      }

      const footer = page.getByTestId('site-footer')
      await footer.scrollIntoViewIfNeeded()
      await expect(footer.getByRole('link', { name: 'Artykuły' })).toBeVisible()
      await expect(footer.getByRole('link', { name: 'RSS' })).toBeVisible()
      await expect(footer.getByRole('link', { name: 'Polityka prywatności' })).toBeVisible()
      await expect(footer.getByRole('link', { name: 'Wróć na górę' })).toBeVisible()

      await page
        .getByRole('navigation', { name: 'Spis treści polityki prywatności' })
        .getByRole('link', { name: '1. Administrator i zakres' })
        .click()
      await expect(toc).not.toHaveAttribute('open', '')
    })

    test('footer Kontakt na telefonie: #kontakt pod sticky header', async ({ page }) => {
      await page.setViewportSize(phone)
      await page.goto('/')
      const footer = page.getByTestId('site-footer')
      await footer.scrollIntoViewIfNeeded()
      await footer.getByRole('link', { name: 'Kontakt' }).click()
      await expect(page).toHaveURL(/\/o-mnie#kontakt$/)
      await expectHeadingClearOfStickyHeader(page, 'kontakt')
    })

    test('404 na telefonie: akcje przed ilustracją', async ({ page }) => {
      await page.setViewportSize(phone)
      const response = await page.goto('/nieznana-sciezka-us17')
      expect(response?.status()).toBe(404)

      const art = page.getByTestId('not-found-art')
      const home = page.getByRole('link', { name: 'Wróć na stronę główną' })
      await expect(art).toBeVisible()
      await expect(home).toBeVisible()
      const artBox = await art.boundingBox()
      const homeBox = await home.boundingBox()
      expect(artBox).not.toBeNull()
      expect(homeBox).not.toBeNull()
      expect(homeBox!.y).toBeLessThan(artBox!.y)
    })
  })
})
