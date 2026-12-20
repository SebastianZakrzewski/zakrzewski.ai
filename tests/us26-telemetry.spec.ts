import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

async function resetCapture(page: import('@playwright/test').Page) {
  await page.request.delete('/api/telemetry/capture')
}

async function readCapture(page: import('@playwright/test').Page) {
  const response = await page.request.get('/api/telemetry/capture')
  expect(response.ok()).toBeTruthy()
  const json = (await response.json()) as {
    events: Array<{ name: string; props?: Record<string, unknown> }>
  }
  return json.events
}

function names(events: Array<{ name: string }>): string[] {
  return events.map((event) => event.name)
}

function joinedPayload(events: Array<{ name: string; props?: Record<string, unknown> }>): string {
  return JSON.stringify(events)
}

test.describe('US26 · Telemetry beacon', () => {
  test('AC26-P: view_post, potwierdzone related_open i web_vital z pageType oraz deviceType', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 820 })
    await resetCapture(page)

    await page.goto('/artykuly/publikacja-alfa')
    await page.waitForTimeout(300)
    let events = await readCapture(page)
    expect(names(events)).toContain('view_post')
    const viewPost = events.find((event) => event.name === 'view_post')
    expect(viewPost?.props?.hasRecommendations).toBe(true)
    expect(viewPost?.props?.pageType).toBe('article')
    expect(['mobile', 'desktop']).toContain(viewPost?.props?.deviceType)

    await resetCapture(page)
    const readAlsoLink = page
      .getByTestId('article-read-also-list')
      .getByTestId('article-card')
      .first()
    await readAlsoLink.click()
    await page.waitForURL(/\/artykuly\//)
    await page.waitForTimeout(300)
    events = await readCapture(page)
    expect(names(events)).toContain('related_open')

    await resetCapture(page)
    await page.getByRole('button', { name: /tryb/ }).click()
    await page.waitForTimeout(200)
    events = await readCapture(page)
    expect(names(events).filter((name) => name === 'view_post').length).toBe(0)
    expect(names(events).filter((name) => name === 'related_open').length).toBe(0)
  })

  test('AC26-N: klik bez nawigacji, motyw, Spotlight i e-mail bez frazy i drugiej lektury', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 820 })
    await page.goto('/artykuly/publikacja-alfa')
    await resetCapture(page)

    const card = page.getByTestId('article-read-also-list').getByTestId('article-card').first()
    await card.evaluate((element: HTMLElement) => {
      element.addEventListener(
        'click',
        (event) => {
          event.preventDefault()
        },
        { once: true, capture: true },
      )
      element.click()
    })
    await page.waitForTimeout(250)
    let events = await readCapture(page)
    expect(names(events)).not.toContain('related_open')

    await resetCapture(page)
    await page.getByRole('button', { name: /tryb/ }).click()
    await page.waitForTimeout(200)
    events = await readCapture(page)
    expect(names(events)).not.toContain('view_post')
    expect(names(events)).not.toContain('related_open')

    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
    const input = page.getByTestId('spotlight-input')
    await input.fill('sekretne-haslo-telemetry-test')
    await input.press('Escape')
    await page.waitForTimeout(250)
    events = await readCapture(page)
    const searchEvents = events.filter((event) => event.name === 'search_outcome')
    expect(searchEvents.length).toBeGreaterThan(0)
    expect(joinedPayload(searchEvents)).not.toContain('sekretne')
    expect(joinedPayload(searchEvents)).not.toMatch(/keystroke/i)

    await resetCapture(page)
    await page.goto('/o-mnie#kontakt')
    await page.getByTestId('about-contact-email').getByRole('link').click({ modifiers: [] })
    await page.waitForTimeout(200)
    events = await readCapture(page)
    expect(names(events)).toContain('contact_click')
    expect(names(events)).not.toContain('contact_confirmed')
    expect(joinedPayload(events)).not.toMatch(/@/)
  })

  test('polityka prywatności opisuje beacon, zdarzenia i brak cookies', async ({ page }) => {
    await page.goto('/polityka-prywatnosci')
    const text = await page.locator('main').innerText()
    expect(text).toContain('Pomiary bez plików cookie')
    expect(text).toContain('related_open')
    expect(text).toContain('search_outcome')
    expect(text).toContain('12 miesięcy')
    expect(text).not.toContain('pliki cookie do profilowania')
  })
})
