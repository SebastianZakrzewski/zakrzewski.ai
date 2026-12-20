import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

async function resetCapture(page: import('@playwright/test').Page) {
  await page.request.delete('/api/telemetry/capture')
}

async function readCapture(page: import('@playwright/test').Page) {
  const response = await page.request.get('/api/telemetry/capture')
  expect(response.ok()).toBeTruthy()
  const json = (await response.json()) as {
    events: Array<{
      name: string
      releaseId?: string
      props?: Record<string, unknown>
    }>
  }
  return json.events
}

function names(events: Array<{ name: string }>): string[] {
  return events.map((event) => event.name)
}

function joinedPayload(events: Array<{ name: string; props?: Record<string, unknown> }>): string {
  return JSON.stringify(events)
}

async function webVitalMetrics(page: import('@playwright/test').Page): Promise<string[]> {
  const events = await readCapture(page)
  return events
    .filter((event) => event.name === 'web_vital')
    .map((event) => String(event.props?.metric ?? ''))
}

test.describe('US26 · Telemetry beacon', () => {
  test('AC26-P: view_post, related_open, releaseId serwera i web_vital LCP/CLS/INP', async ({
    page,
  }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 1200, height: 820 })
    await resetCapture(page)

    await page.goto('/artykuly/publikacja-alfa')
    await page.waitForTimeout(400)
    let events = await readCapture(page)
    expect(names(events)).toContain('view_post')
    const viewPost = events.find((event) => event.name === 'view_post')
    expect(viewPost?.props?.hasRecommendations).toBe(true)
    expect(viewPost?.props?.pageType).toBe('article')
    expect(['mobile', 'desktop']).toContain(viewPost?.props?.deviceType)
    expect(viewPost?.releaseId).toBeTruthy()
    expect(viewPost?.props).not.toHaveProperty('releaseId')

    await page.evaluate(() => {
      window.scrollBy(0, 320)
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
      )
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
      )
    })
    await page.locator('main').click({ position: { x: 40, y: 120 } })
    await page.getByRole('button', { name: /tryb/ }).click()
    await page.waitForTimeout(200)
    await page.setViewportSize({ width: 1180, height: 800 })
    await page.keyboard.press('Tab')
    await page.getByRole('button', { name: /tryb/ }).click()
    await page.evaluate(() => {
      const block = document.createElement('p')
      block.textContent = 'Probe układu'
      block.style.height = '120px'
      document.querySelector('main')?.prepend(block)
    })
    await page.waitForTimeout(200)
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        get: () => 'hidden',
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.waitForTimeout(400)
    for (const metric of ['LCP', 'INP', 'CLS'] as const) {
      await expect
        .poll(
          async () => {
            const metrics = await webVitalMetrics(page)
            return metrics.includes(metric)
          },
          { timeout: 20_000 },
        )
        .toBe(true)
    }

    const vitals = (await readCapture(page)).filter((event) => event.name === 'web_vital')
    const cls = vitals.find((event) => event.props?.metric === 'CLS')
    expect(typeof cls?.props?.value).toBe('number')
    expect(cls?.props?.value).toBeLessThan(1)

    await resetCapture(page)
    const readAlsoLink = page
      .getByTestId('article-read-also-list')
      .getByTestId('article-card')
      .first()
    await readAlsoLink.click()
    await page.waitForURL(/\/artykuly\//)
    await page.waitForTimeout(400)
    events = await readCapture(page)
    expect(names(events)).toContain('related_open')
    const related = events.find((event) => event.name === 'related_open')
    expect(related?.releaseId).toBeTruthy()

    await resetCapture(page)
    await page.getByRole('button', { name: /tryb/ }).click()
    await page.waitForTimeout(200)
    events = await readCapture(page)
    expect(names(events).filter((name) => name === 'view_post').length).toBe(0)
    expect(names(events).filter((name) => name === 'related_open').length).toBe(0)
  })

  test('AC26-N: preventDefault + późniejsze wejście bez related_open', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 820 })
    await page.goto('/artykuly/publikacja-alfa')
    await resetCapture(page)

    const card = page.getByTestId('article-read-also-list').getByTestId('article-card').first()
    const targetHref = await card.getAttribute('href')
    expect(targetHref).toBeTruthy()

    await card.evaluate((element: HTMLElement) => {
      element.addEventListener(
        'click',
        (event) => {
          event.preventDefault()
        },
        { once: true },
      )
      element.click()
    })
    await page.waitForTimeout(250)
    expect(page.url()).toContain('publikacja-alfa')

    await resetCapture(page)
    await page.goto(targetHref!)
    await page.waitForTimeout(400)
    const events = await readCapture(page)
    expect(names(events)).not.toContain('related_open')
  })

  test('AC26-N: motyw, Spotlight i e-mail bez frazy i drugiej lektury', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 820 })
    await page.goto('/artykuly/publikacja-alfa')
    await page.waitForTimeout(500)
    await resetCapture(page)
    await page.getByRole('button', { name: /tryb/ }).click()
    await page.waitForTimeout(200)
    let events = await readCapture(page)
    expect(names(events)).not.toContain('view_post')
    expect(names(events)).not.toContain('related_open')

    await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
    const input = page.getByTestId('spotlight-input')
    await input.fill('sekretne-haslo-telemetry-test')
    await expect(page.getByTestId('spotlight-empty')).toBeVisible()
    await input.press('Escape')
    await expect(page.getByTestId('spotlight-dialog')).toHaveCount(0)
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

  test('polityka prywatności opisuje beacon, log serwera i sessionStorage', async ({ page }) => {
    await page.goto('/polityka-prywatnosci')
    const text = await page.locator('main').innerText()
    expect(text).toContain('Pomiary bez plików cookie')
    expect(text).toContain('logu serwera')
    expect(text).toContain('sessionStorage')
    expect(text).toContain('related_open')
    expect(text).toContain('12 miesięcy')
  })
})
