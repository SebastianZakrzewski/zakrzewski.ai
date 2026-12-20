import { expect, test } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

test.use({ javaScriptEnabled: true })

const LONG_ARTICLE_SLUG = 'publikacja-alfa'
const SHORT_ARTICLE_SLUG = 'publikacja-beta'
const MOBILE = { width: 390, height: 820 }

test.describe('US14 · Nawigacja w tekście', () => {
  test('AC14-P: wybór drugiej pozycji spisu zamyka listę, ustawia fragment i fokus', async ({
    page,
  }) => {
    await page.goto(postHref(LONG_ARTICLE_SLUG))

    const tocToggle = page.getByTestId('article-toc-toggle')
    await expect(tocToggle).toBeVisible()
    await tocToggle.click()
    await expect(tocToggle).toHaveAttribute('aria-expanded', 'true')

    const links = page.getByTestId('article-toc-link')
    await expect(links).toHaveCount(3)
    const second = links.nth(1)
    await expect(second).toHaveText('Drugi rozdział')

    await second.click()

    await expect(tocToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(page).toHaveURL(/#drugi-rozdzial$/)

    const heading = page.locator('#drugi-rozdzial')
    await expect(heading).toBeVisible()
    await expect(heading).toBeFocused()
    await expect(heading).toHaveText('Drugi rozdział')
  })

  test('AC14-N: artykuł bez śródtytułów nie pokazuje pustego spisu', async ({ page }) => {
    await page.goto(postHref(SHORT_ARTICLE_SLUG))
    await expect(page.getByTestId('article-reading')).toBeVisible()
    await expect(page.getByTestId('article-toc')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Spis treści' })).toHaveCount(0)
  })

  test('AC14-B: na telefonie „Czytaj także” ma dwa inne teksty ułożone pionowo', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE)
    await page.goto(postHref(LONG_ARTICLE_SLUG))

    const section = page.getByTestId('article-read-also')
    await expect(section).toBeVisible()
    await expect(section.getByRole('heading', { level: 2, name: 'Czytaj także' })).toBeVisible()

    const cards = section.getByTestId('article-card')
    await expect(cards).toHaveCount(2)
    await expect(
      cards.filter({ hasNot: page.locator(`[data-slug="${LONG_ARTICLE_SLUG}"]`) }),
    ).toHaveCount(2)

    const slugs = await cards.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-slug')),
    )
    expect(new Set(slugs).size).toBe(2)
    expect(slugs).not.toContain(LONG_ARTICLE_SLUG)

    const firstBox = await cards.nth(0).boundingBox()
    const secondBox = await cards.nth(1).boundingBox()
    expect(firstBox).not.toBeNull()
    expect(secondBox).not.toBeNull()
    expect(secondBox!.y).toBeGreaterThan(firstBox!.y)
    expect(Math.abs(secondBox!.x - firstBox!.x)).toBeLessThan(4)
  })
})
