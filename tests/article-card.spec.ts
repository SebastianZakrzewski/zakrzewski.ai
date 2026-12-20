import { expect, test } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

test.use({ javaScriptEnabled: true })

const NEWEST_SLUG = 'publikacja-gamma'
const LONG_TITLE =
  'Czy maszyna naprawdę wie, co mówi, gdy odpowiada na pytanie o przyszłość sztucznej inteligencji w polskim biznesie?'

async function setTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  await page.evaluate((value) => {
    if (value === 'dark') document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }, theme)
}

test.describe('US07 · Karta artykułu (SEL-226)', () => {
  test('AC07-P: jeden link, fokus, podkreślony tytuł i poprawny postHref', async ({ page }) => {
    await page.goto('/artykuly')
    const cards = page.locator('[data-testid="article-card"]')
    await expect(cards).toHaveCount(3)

    const first = cards.first()
    const href = postHref(NEWEST_SLUG)
    await expect(first).toHaveAttribute('href', href)
    await expect(first.locator('a')).toHaveCount(0)

    await first.focus()
    const focusedCard = page.locator('[data-testid="article-card"]:focus-visible')
    await expect(focusedCard).toHaveCount(1)

    const outline = await focusedCard.evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        width: style.outlineWidth,
        style: style.outlineStyle,
        color: style.outlineColor,
      }
    })
    expect(outline.width).not.toBe('0px')
    expect(outline.style).not.toBe('none')

    const titleDecoration = await focusedCard
      .locator('h2')
      .first()
      .evaluate((el) => {
        return getComputedStyle(el).textDecorationLine
      })
    expect(titleDecoration).toContain('underline')

    await focusedCard.press('Enter')
    await expect(page).toHaveURL(href)
    await expect(page.locator('article')).toHaveAttribute('data-href', href)
  })

  test('AC07-N: awaria obrazu nie zapada rezerwacji ilustracji, link działa', async ({ page }) => {
    await page.route('**/posts/**/*.webp', (route) => route.abort('failed'))
    await page.goto('/artykuly')

    const first = page.locator('[data-testid="article-card"]').first()
    const cover = first.getByTestId('article-card-cover')
    const ratio = await cover.evaluate((el) => {
      const style = getComputedStyle(el)
      return style.aspectRatio
    })
    expect(ratio).not.toBe('auto')
    expect(ratio).not.toBe('')

    const box = await cover.boundingBox()
    expect(box).toBeTruthy()
    expect(box!.height).toBeGreaterThan(0)
    expect(box!.width).toBeGreaterThan(0)

    const href = await first.getAttribute('href')
    expect(href).toBe(postHref(NEWEST_SLUG))
    await first.click()
    await expect(page).toHaveURL(href!)
  })

  test('AC07-B: pełny długi tytuł przy 1024 px, alt="" i nazwa linku bez duplikatu alt', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 900 })

    for (const theme of ['light', 'dark'] as const) {
      await page.goto('/artykuly')
      await setTheme(page, theme)

      const card = page.locator(`[data-testid="article-card"][data-slug="${NEWEST_SLUG}"]`).first()
      await expect(card).toBeVisible()

      const title = card.locator('h2').first()
      await expect(title).toHaveText(LONG_TITLE)

      const clipped = await title.evaluate((el) => {
        const style = getComputedStyle(el)
        const lineClamp =
          style.webkitLineClamp !== 'none' && style.webkitLineClamp !== ''
            ? Number(style.webkitLineClamp)
            : 0
        const overflowY = style.overflowY
        const overflowHidden = style.overflow === 'hidden' || overflowY === 'hidden'
        const scrollClipped = el.scrollHeight > el.clientHeight + 1
        return { lineClamp, overflowHidden, scrollClipped }
      })
      expect(clipped.lineClamp).toBe(0)
      expect(clipped.overflowHidden).toBe(false)
      expect(clipped.scrollClipped).toBe(false)

      const img = card.locator('img').first()
      await expect(img).toHaveAttribute('alt', '')

      const accessibleName = await card.evaluate((el) => {
        const labelled = el.getAttribute('aria-labelledby')
        if (labelled) return labelled
        return (el as HTMLElement).innerText.replace(/\s+/g, ' ').trim()
      })
      expect(accessibleName).toContain(LONG_TITLE)
      expect(accessibleName).not.toContain('Okładka')
    }
  })
})
