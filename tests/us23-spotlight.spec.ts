import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const SPOTLIGHT_TOKEN = 'wyjatekxspotlight8731'
const ALFA_SLUG = 'publikacja-alfa'
const NO_MATCH_QUERY = 'zzzz-us23-brak-trafien'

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

  test('AC23-B: szkielet nie przejmuje fokusu; spóźniona odpowiedź nie nadpisuje nowszej frazy', async ({
    page,
  }) => {
    const staleSlug = 'wynik-stary-us23'

    const slowPayload = {
      version: 1 as const,
      records: [
        {
          slug: staleSlug,
          title: `Stary ${SPOTLIGHT_TOKEN}`,
          tags: [SPOTLIGHT_TOKEN],
          text: 'stary',
          label: 'explainer',
          minutes: 2,
        },
        {
          slug: ALFA_SLUG,
          title: `Świeży ${SPOTLIGHT_TOKEN}`,
          tags: [SPOTLIGHT_TOKEN],
          text: 'nowy',
          label: 'explainer',
          minutes: 4,
        },
      ],
    }

    let resolveFirstGate: (() => void) | undefined

    await page.route('**/search/index.*.json', async (route) => {
      await new Promise<void>((resolve) => {
        resolveFirstGate = resolve
      })
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(slowPayload),
      })
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

    const input = page.getByTestId('spotlight-input')
    await expect(page.getByTestId('spotlight-skeleton')).toBeVisible()
    await expect(input).toBeFocused()

    const latestQuery = 'Świeży'
    await input.fill(latestQuery)

    resolveFirstGate?.()

    await expect(
      page.getByTestId('spotlight-results').locator(`[data-slug="${ALFA_SLUG}"]`),
    ).toHaveCount(1)
    await expect(
      page.getByTestId('spotlight-results').locator(`[data-slug="${staleSlug}"]`),
    ).toHaveCount(0)
    await expect(input).toBeFocused()
    await expect(page.getByTestId('spotlight-skeleton')).toHaveCount(0)
    await expect(input).toHaveValue(latestQuery)

    await page.unroute('**/search/index.*.json')

    let attempt = 0
    let resolveRetryGate: (() => void) | undefined
    await page.route('**/search/index.*.json', async (route) => {
      attempt += 1
      if (attempt === 1) {
        await route.abort('failed')
        return
      }
      await new Promise<void>((resolve) => {
        resolveRetryGate = resolve
      })
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          version: 1,
          records: [
            {
              slug: staleSlug,
              title: `Tylko stary ${SPOTLIGHT_TOKEN}`,
              tags: [SPOTLIGHT_TOKEN, 'stary-tylko'],
              text: 'stary',
              label: 'explainer',
              minutes: 2,
            },
            {
              slug: ALFA_SLUG,
              title: `Świeży ${SPOTLIGHT_TOKEN}`,
              tags: [SPOTLIGHT_TOKEN],
              text: 'nowy',
              label: 'explainer',
              minutes: 4,
            },
          ],
        }),
      })
    })

    await page.getByTestId('spotlight-close').click()
    await page.reload()
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()

    const retryInput = page.getByTestId('spotlight-input')
    await expect(page.getByTestId('spotlight-error')).toBeVisible()
    await page.getByTestId('spotlight-retry').click()
    await retryInput.fill(latestQuery)
    await expect(retryInput).toBeFocused()

    resolveRetryGate?.()

    const results = page.getByTestId('spotlight-results')
    await expect(results.locator(`[data-slug="${staleSlug}"]`)).toHaveCount(0)
    const freshRow = results.locator(`[data-slug="${ALFA_SLUG}"]`)
    await expect(freshRow).toHaveCount(1)
    await expect(freshRow).toContainText(latestQuery)
    await expect(retryInput).toHaveValue(latestQuery)
    await expect(retryInput).toBeFocused()
    await expect(page.getByTestId('spotlight-skeleton')).toHaveCount(0)
  })
})
