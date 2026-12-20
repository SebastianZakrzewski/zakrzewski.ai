import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const SPOTLIGHT_TOKEN = 'wyjatekxspotlight8731'
const ALFA_SLUG = 'publikacja-alfa'
const ALFA_TITLE = 'Pierwsza publikacja wyjatekxspotlight8731'

const desktop = { width: 1200, height: 820 }
const phoneShort = { width: 390, height: 420 }

async function scrollPageDown(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const pad = document.createElement('div')
    pad.setAttribute('data-testid', 'scroll-pad')
    pad.style.height = '2400px'
    document.body.appendChild(pad)
    window.scrollTo(0, 640)
  })
  const scrollY = await page.evaluate(() => window.scrollY)
  expect(scrollY).toBeGreaterThan(0)
  return scrollY
}

test.describe('US22 · Obsługa Spotlight', () => {
  test('AC22-P: lupa, Ctrl+K, ⌘K, strzałki, Enter i dostępność aktywnego wyniku', async ({
    page,
  }) => {
    await page.setViewportSize(desktop)
    await page.goto('/artykuly/przykladowy-wpis')
    await scrollPageDown(page)

    const searchButton = page.getByRole('button', { name: 'Otwórz wyszukiwarkę' })

    await searchButton.click()
    await expect(page.getByTestId('spotlight-dialog')).toHaveCount(1)
    await expect(page.getByTestId('spotlight-input')).toBeFocused()

    await page.getByTestId('spotlight-close').click()
    await expect(searchButton).toBeFocused()

    await page.keyboard.press('Control+K')
    await expect(page.getByTestId('spotlight-dialog')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(searchButton).toBeFocused()

    await page.keyboard.press('Meta+K')
    await expect(page.getByTestId('spotlight-dialog')).toHaveCount(1)

    const dialog = page.getByTestId('spotlight-dialog')
    await expect(dialog).toHaveAttribute('data-phase', 'ready')

    const input = page.getByTestId('spotlight-input')
    await input.fill(SPOTLIGHT_TOKEN)

    const results = page.getByTestId('spotlight-results')
    await expect(results.locator(`[data-slug="${ALFA_SLUG}"]`)).toHaveCount(1)
    await expect(results.locator('[role="option"][aria-selected="true"]')).toHaveCount(1)

    await input.press('ArrowDown')
    const activeOption = results.locator('[role="option"][aria-selected="true"]')
    await expect(activeOption).toHaveAttribute('data-slug', ALFA_SLUG)
    await expect(input).toHaveAttribute('aria-activedescendant', /.+-option-publikacja-alfa/)

    await input.press('Enter')
    await expect(page).toHaveURL(`/artykuly/${ALFA_SLUG}`)
    await expect(page.getByRole('heading', { level: 1, name: ALFA_TITLE })).toBeVisible()
  })

  test('AC22-N: brak trafień — Enter, Tab, Escape i pozycja przewinięcia', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/artykuly/przykladowy-wpis')
    const scrollBefore = await scrollPageDown(page)

    const startUrl = page.url()
    const searchButton = page.getByRole('button', { name: 'Otwórz wyszukiwarkę' })
    await searchButton.click()

    const input = page.getByTestId('spotlight-input')
    await input.fill('zzzz-bez-trafien-us22')
    await expect(page.getByTestId('spotlight-results')).toContainText('Brak wyników')

    await input.press('Enter')
    await expect(page).toHaveURL(startUrl)

    await input.press('Tab')
    await expect(page.getByTestId('spotlight-close')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(input).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(searchButton).toBeFocused()
    await expect(page.getByTestId('spotlight-dialog')).toHaveCount(0)
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(scrollBefore)
  })

  test.describe('AC22-B telefon', () => {
    test.use({ hasTouch: true, viewport: phoneShort })

    test('przewijanie listy i dotknięcie ostatniego wyniku', async ({ page }) => {
      const manyRecords = Array.from({ length: 24 }, (_, index) => ({
        slug: `wynik-${index}`,
        title: `Wynik testowy ${index} ${SPOTLIGHT_TOKEN}`,
        tags: [SPOTLIGHT_TOKEN],
        text: `Treść wyniku ${index}`,
        label: 'explainer',
        minutes: 4,
      }))
      manyRecords[manyRecords.length - 1] = {
        slug: ALFA_SLUG,
        title: ALFA_TITLE,
        tags: [SPOTLIGHT_TOKEN],
        text: 'Treść alfa',
        label: 'explainer',
        minutes: 5,
      }

      await page.route('**/search/index.*.json', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ version: 1, records: manyRecords }),
        })
      })

      await page.goto('/')
      await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

      const input = page.getByTestId('spotlight-input')
      const close = page.getByTestId('spotlight-close')
      await input.fill(SPOTLIGHT_TOKEN)

      const panel = page.getByTestId('spotlight-results')
      await expect(panel).toBeVisible()

      await panel.evaluate((node) => {
        node.scrollTop = node.scrollHeight
      })

      const inputBox = await input.boundingBox()
      const closeBox = await close.boundingBox()
      const viewport = page.viewportSize()
      expect(inputBox).not.toBeNull()
      expect(closeBox).not.toBeNull()
      expect(viewport).not.toBeNull()
      expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(viewport!.height)
      expect(closeBox!.y + closeBox!.height).toBeLessThanOrEqual(viewport!.height)

      const lastRow = panel.locator(`[data-slug="${ALFA_SLUG}"]`).last()
      await lastRow.scrollIntoViewIfNeeded()
      await lastRow.locator('a').tap()
      await expect(page).toHaveURL(`/artykuly/${ALFA_SLUG}`)
      await expect(page.getByRole('heading', { level: 1, name: ALFA_TITLE })).toBeVisible()
    })
  })
})
