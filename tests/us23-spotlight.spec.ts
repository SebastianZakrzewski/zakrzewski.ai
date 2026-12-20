import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const SPOTLIGHT_TOKEN = 'wyjatekxspotlight8731'
const ALFA_SLUG = 'publikacja-alfa'
const BETA_SLUG = 'publikacja-beta'
const NO_MATCH_QUERY = 'zzzz-us23-brak-trafien'
const LATEST_QUERY = 'Świeży'

function dualCatalogPayload() {
  return {
    version: 1 as const,
    records: [
      {
        slug: ALFA_SLUG,
        title: `Świeży artykuł ${SPOTLIGHT_TOKEN}`,
        tags: [SPOTLIGHT_TOKEN],
        text: 'treść alfa',
        label: 'explainer',
        minutes: 4,
      },
      {
        slug: BETA_SLUG,
        title: `Drugi artykuł ${SPOTLIGHT_TOKEN}`,
        tags: [SPOTLIGHT_TOKEN],
        text: 'treść beta bez świeżego słowa',
        label: 'explainer',
        minutes: 3,
      },
    ],
  }
}

test.describe('US23 · Brak wyniku i awaria Spotlight', () => {
  test('AC23-P: brak trafień — fraza, wyczyść, ponów i archiwum', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 820 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

    const input = page.getByTestId('spotlight-input')
    await input.fill(NO_MATCH_QUERY)
    await expect(page.getByTestId('spotlight-empty')).toBeVisible()
    await expect(input).toHaveValue(NO_MATCH_QUERY)

    await page.getByTestId('spotlight-clear-query').click()
    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()
    await expect(page.getByTestId('spotlight-results')).toContainText('Proponowane lektury')
    await expect(page.getByTestId('spotlight-empty')).toHaveCount(0)

    await input.fill(NO_MATCH_QUERY)
    await expect(page.getByTestId('spotlight-empty')).toBeVisible()

    await page.getByTestId('spotlight-empty-archive-link').click()
    await expect(page).toHaveURL('/artykuly')
    await expect(page.getByTestId('spotlight-dialog')).toHaveCount(0)
  })

  test('AC23-N: awaria indeksu, ponowienie i ogłoszenie liczby wyników', async ({ page }) => {
    let attempts = 0
    const goodPayload = {
      version: 1 as const,
      records: [
        {
          slug: ALFA_SLUG,
          title: `Tytuł ${SPOTLIGHT_TOKEN}`,
          tags: [SPOTLIGHT_TOKEN],
          text: 'Treść',
          label: 'explainer',
          minutes: 3,
        },
      ],
    }

    await page.route('**/search/index.*.json', async (route) => {
      attempts += 1
      if (attempts === 1) {
        await route.abort('failed')
        return
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(goodPayload),
      })
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

    const input = page.getByTestId('spotlight-input')
    await input.fill(SPOTLIGHT_TOKEN)

    const error = page.getByTestId('spotlight-error')
    await expect(error).toBeVisible()
    await expect(error).toHaveAttribute('role', 'alert')
    await expect(page.getByTestId('spotlight-archive-link')).toHaveAttribute('href', '/artykuly')
    await expect(input).toHaveValue(SPOTLIGHT_TOKEN)

    await page.getByTestId('spotlight-retry').click()
    await expect(error).toHaveCount(0)
    await expect(
      page.getByTestId('spotlight-results').locator(`[data-slug="${ALFA_SLUG}"]`),
    ).toHaveCount(1)
    await expect(page.locator('[aria-live="polite"]')).toContainText('1 wyników')
  })

  test('AC23-B: szkielet nie przejmuje fokusu; filtrowanie i fokus po ponowieniu', async ({
    page,
  }) => {
    const payload = dualCatalogPayload()
    let resolveSlowLoad: (() => void) | undefined

    await page.route('**/search/index.*.json', async (route) => {
      await new Promise<void>((resolve) => {
        resolveSlowLoad = resolve
      })
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(payload),
      })
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

    const dialog = page.getByTestId('spotlight-dialog')
    const input = page.getByTestId('spotlight-input')
    const live = page.locator('[aria-live="polite"]')
    const results = page.getByTestId('spotlight-results')

    await expect(dialog).toHaveAttribute('data-phase', 'initialLoad')
    await expect(page.getByTestId('spotlight-skeleton')).toBeVisible()
    await expect(input).toBeFocused()

    resolveSlowLoad?.()
    resolveSlowLoad = undefined

    await expect(dialog).toHaveAttribute('data-phase', 'ready')
    await expect(page.getByTestId('spotlight-skeleton')).toHaveCount(0)
    await expect(results.locator(`[data-slug="${ALFA_SLUG}"]`)).toHaveCount(1)
    await expect(results.locator(`[data-slug="${BETA_SLUG}"]`)).toHaveCount(1)
    await expect(live).toContainText('Proponowane lektury')

    await input.fill(LATEST_QUERY)
    await expect(results.locator(`[data-slug="${ALFA_SLUG}"]`)).toHaveCount(1)
    await expect(results.locator(`[data-slug="${BETA_SLUG}"]`)).toHaveCount(0)
    await expect(live).toContainText('1 wyników')
    await expect(live).not.toContainText('Proponowane lektury')
    await expect(input).toHaveValue(LATEST_QUERY)

    await page.unroute('**/search/index.*.json')

    let fetchWave = 0
    let resolveRetry: (() => void) | undefined

    await page.route('**/search/index.*.json', async (route) => {
      fetchWave += 1
      if (fetchWave === 1) {
        await route.abort('failed')
        return
      }
      await new Promise<void>((resolve) => {
        resolveRetry = resolve
      })
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(payload),
      })
    })

    await page.getByTestId('spotlight-close').click()
    await page.reload()
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

    const retryInput = page.getByTestId('spotlight-input')
    await expect(page.getByTestId('spotlight-error')).toBeVisible()

    await retryInput.fill(LATEST_QUERY)
    const retryButton = page.getByTestId('spotlight-retry')
    await retryButton.click()
    await expect(retryInput).not.toBeFocused()

    resolveRetry?.()

    await expect(dialog).toHaveAttribute('data-phase', 'ready')
    await expect(results.locator(`[data-slug="${ALFA_SLUG}"]`)).toHaveCount(1)
    await expect(results.locator(`[data-slug="${BETA_SLUG}"]`)).toHaveCount(0)
    await expect(live).toContainText('1 wyników')
    await expect(retryInput).toHaveValue(LATEST_QUERY)
    await expect(retryInput).toBeFocused()
  })
})
