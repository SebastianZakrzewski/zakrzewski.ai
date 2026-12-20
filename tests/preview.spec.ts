import { test, expect } from '@playwright/test'
for (const width of [320, 390, 768, 1200, 1440]) {
  test('Podgląd MDX bez JS ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 })
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    expect(response?.headers()['x-robots-tag']).toContain('noindex')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Zrozumieć AI. Zrozumieć przyszłość.',
    )
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}
test('Brak publicznych szkiców i nieznanych tras', async ({ request }) => {
  for (const path of [
    '/artykuly/testowy-szkic',
    '/content/posts/testowy-szkic/index.mdx',
    '/nieznana',
  ])
    expect((await request.get(path)).status()).toBe(404)
})
