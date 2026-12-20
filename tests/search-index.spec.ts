import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const SPOTLIGHT_TOKEN = 'wyjatekxspotlight8731'
const ALFA_SLUG = 'publikacja-alfa'

test.describe('US21 · Lokalny indeks', () => {
  test('AC21-B: brak żądań indeksu przed otwarciem, jedno pobranie i jeden wynik mimo filtrów', async ({
    page,
  }) => {
    const indexRequests: string[] = []

    await page.route('**/search/index.*.json', async (route) => {
      indexRequests.push(route.request().url())
      await route.continue()
    })

    await page.goto(`/artykuly?kategoria=technology`)

    await expect(
      page.getByTestId('article-card-list').locator(`[data-slug="${ALFA_SLUG}"]`),
    ).toHaveCount(0)
    expect(indexRequests).toHaveLength(0)

    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
    await expect(page.getByTestId('spotlight-dialog')).toBeVisible()

    const input = page.getByTestId('spotlight-input')
    await input.fill(SPOTLIGHT_TOKEN.slice(0, 4))
    await input.fill(SPOTLIGHT_TOKEN)

    await expect.poll(() => indexRequests.length, { timeout: 15_000 }).toBe(1)

    const slugRows = page.getByTestId('spotlight-results').locator(`[data-slug="${ALFA_SLUG}"]`)
    await expect(slugRows).toHaveCount(1)
    await expect(slugRows.first()).toBeVisible()
  })

  test('AC21-B: awaria pobrania indeksu pokazuje archiwum', async ({ page }) => {
    await page.route('**/search/index.*.json', (route) => route.abort('failed'))

    await page.goto('/')
    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
    await expect(page.getByTestId('spotlight-error')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Przejdź do archiwum' })).toHaveAttribute(
      'href',
      '/artykuly',
    )
  })
})
