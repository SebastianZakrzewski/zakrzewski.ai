import { expect, test } from '@playwright/test'

test.describe('Hybrid Editorial · kontrolki artykułu', () => {
  test('udostępnianie i metadane używają Inter, nie Lora', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: true })
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
      navigator.clipboard.writeText = () => Promise.reject(new Error('denied'))
    })
    const page = await context.newPage()
    await page.setViewportSize({ width: 1200, height: 900 })
    await page.goto('/artykuly/publikacja-alfa')

    const share = page.getByTestId('article-share-action')
    await expect(share).toBeVisible()
    await share.click()
    const input = page.getByTestId('article-share-manual-url')
    await expect(input).toBeVisible()

    for (const control of [share, input]) {
      const font = await control.evaluate((node) => getComputedStyle(node).fontFamily.toLowerCase())
      expect(font).toContain('inter')
      expect(font).not.toContain('lora')
    }

    const radius = await share.evaluate((node) => parseFloat(getComputedStyle(node).borderRadius))
    expect(radius).toBeGreaterThanOrEqual(999)

    const experiment = page.getByTestId('article-experiment-status')
    if ((await experiment.count()) > 0) {
      const font = await experiment.evaluate((node) =>
        getComputedStyle(node).fontFamily.toLowerCase(),
      )
      expect(font).toContain('inter')
      expect(font).not.toContain('lora')
    }

    await context.close()
  })
})
