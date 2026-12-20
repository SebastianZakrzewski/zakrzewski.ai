import { expect, test } from '@playwright/test'
import { categoryLabel } from '../src/features/content/post-labels.ts'
import { postHref } from '../src/features/content/post-href.ts'

test.use({ javaScriptEnabled: true })

const NEWEST_SLUG = 'publikacja-gamma'
const LONG_TITLE =
  'Czy maszyna naprawdę wie, co mówi, gdy odpowiada na pytanie o przyszłość sztucznej inteligencji w polskim biznesie?'
const GAMMA_COVER_ALT = 'Okładka trzeciej publikacji testowej.'

const CARD_FIXTURES = [
  {
    slug: 'publikacja-gamma',
    title: LONG_TITLE,
    category: 'business' as const,
    format: 'essay' as const,
  },
  {
    slug: 'publikacja-beta',
    title: 'Druga publikacja testowa',
    category: 'technology' as const,
    format: 'guide' as const,
  },
  {
    slug: 'publikacja-alfa',
    title: 'Pierwsza publikacja wyjatekxspotlight8731',
    category: 'ai' as const,
    format: 'explainer' as const,
  },
]

async function setTheme(page: import('@playwright/test').Page, theme: 'light' | 'dark') {
  await page.evaluate((value) => {
    if (value === 'dark') document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }, theme)
}

async function tabUntilCardIndexFocused(
  page: import('@playwright/test').Page,
  cards: import('@playwright/test').Locator,
  index: number,
) {
  for (let step = 0; step < 60; step += 1) {
    if (await cards.nth(index).evaluate((el) => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Fokus nie dotarł do karty o indeksie ${index} klawiszem Tab.`)
}

async function assertCoverAfterImageFailure(card: import('@playwright/test').Locator) {
  const cover = card.getByTestId('article-card-cover')
  const img = card.locator('img').first()
  await expect
    .poll(async () => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 0))
    .toBe(true)

  const box = await cover.boundingBox()
  expect(box).toBeTruthy()
  expect(box!.height).toBeGreaterThanOrEqual(120)
  expect(Math.abs(box!.width / box!.height - 4 / 3)).toBeLessThan(0.05)

  await expect(card.locator('h2').first()).toBeVisible()
}

test.describe('US07 · Karta artykułu (SEL-226)', () => {
  test('AC07-P: jeden link, fokus, podkreślony tytuł i poprawny postHref', async ({ page }) => {
    await page.goto('/artykuly')
    const cards = page.locator('[data-testid="article-card"]')
    await expect(cards).toHaveCount(CARD_FIXTURES.length)

    for (const [index, fixture] of CARD_FIXTURES.entries()) {
      const card = cards.nth(index)
      await expect(card).toHaveAttribute('data-slug', fixture.slug)
      await expect(card).toHaveAttribute('href', postHref(fixture.slug))

      const title = card.locator('h2').first()
      await expect(title).toBeVisible()
      await expect(title).toHaveText(fixture.title)

      await expect(card.getByText(categoryLabel(fixture.category), { exact: true })).toBeVisible()
      await expect(card.getByText(/\d+ min czytania/)).toBeVisible()

      const nestedTabbables = await card.evaluate((el) => {
        return el.querySelectorAll(
          'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ).length
      })
      expect(nestedTabbables).toBe(0)
      await expect(card.locator('a')).toHaveCount(0)
    }

    await page.getByRole('main').focus()
    await tabUntilCardIndexFocused(page, cards, 0)
    await expect(cards.nth(0)).toBeFocused()

    for (let index = 0; index < CARD_FIXTURES.length; index += 1) {
      const card = cards.nth(index)
      await expect(card).toBeFocused()

      const outline = await card.evaluate((el) => {
        const style = getComputedStyle(el)
        return { width: style.outlineWidth, style: style.outlineStyle }
      })
      expect(outline.width).not.toBe('0px')
      expect(outline.style).not.toBe('none')

      const titleDecoration = await card
        .locator('h2')
        .first()
        .evaluate((el) => getComputedStyle(el).textDecorationLine)
      expect(titleDecoration).toContain('underline')

      if (index < CARD_FIXTURES.length - 1) {
        await page.keyboard.press('Tab')
        await expect(cards.nth(index + 1)).toBeFocused()
      }
    }

    const href = postHref(CARD_FIXTURES[0].slug)
    await cards.nth(0).focus()
    await cards.nth(0).press('Enter')
    await expect(page).toHaveURL(href)
    await expect(page.locator('article')).toHaveAttribute('data-href', href)
  })

  for (const failure of [
    { label: 'abort', handle: (route: import('@playwright/test').Route) => route.abort('failed') },
    {
      label: 'HTTP 500',
      handle: (route: import('@playwright/test').Route) =>
        route.fulfill({ status: 500, body: 'cover error' }),
    },
  ] as const) {
    test(`AC07-N (${failure.label}): awaria obrazu nie zapada rezerwacji ilustracji, link działa`, async ({
      page,
    }) => {
      await page.route('**/posts/**/*.webp', (route) => failure.handle(route))
      await page.goto('/artykuly')

      const first = page.locator('[data-testid="article-card"]').first()
      await assertCoverAfterImageFailure(first)

      const href = postHref(NEWEST_SLUG)
      expect(await first.getAttribute('href')).toBe(href)
      await first.click()
      await expect(page).toHaveURL(href)
    })
  }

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

      const escapedTitle = LONG_TITLE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      await expect(card).toHaveAccessibleName(new RegExp(escapedTitle))
      await expect(card).not.toHaveAccessibleName(
        new RegExp(GAMMA_COVER_ALT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      )

      const ariaTree = await card.ariaSnapshot()
      const quoted = ariaTree.match(/- link "([^"]+)"/)?.[1]
      expect(quoted).toBeTruthy()
      expect(quoted!.split(LONG_TITLE).length - 1).toBe(1)
    }
  })
})
