import { expect, test } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

const LONG_ARTICLE_SLUG = 'publikacja-alfa'
const SHORT_ARTICLE_SLUG = 'publikacja-beta'
const MOBILE = { width: 390, height: 820 }
const DESKTOP = { width: 1200, height: 820 }
const SECOND_HEADING_ID = 'drugi-rozdzial'

async function stickyHeaderBottom(page: import('@playwright/test').Page): Promise<number> {
  const header = page.locator('body > header').first()
  const box = await header.boundingBox()
  expect(box).not.toBeNull()
  return box!.y + box!.height
}

async function assertHeadingBelowStickyHeader(
  page: import('@playwright/test').Page,
  headingSelector: string,
): Promise<void> {
  const heading = page.locator(headingSelector)
  await expect(heading).toBeVisible()
  const headingBox = await heading.boundingBox()
  expect(headingBox).not.toBeNull()
  const headerBottom = await stickyHeaderBottom(page)
  expect(headingBox!.y).toBeGreaterThanOrEqual(headerBottom - 1)
}

test.describe('US14 · Nawigacja w tekście (JS)', () => {
  test.use({ javaScriptEnabled: true })

  for (const viewport of [DESKTOP, MOBILE] as const) {
    test(`AC14-P (${viewport.width}px): spis zamyka się, fragment, fokus i nagłówek pod sticky header`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.goto(postHref(LONG_ARTICLE_SLUG))

      const details = page.getByTestId('article-toc-details')
      await expect(details).not.toHaveAttribute('open')
      await page.getByTestId('article-toc-toggle').click()
      await expect(details).toHaveAttribute('open', '')

      const links = page.getByTestId('article-toc-link')
      await expect(links).toHaveCount(3)
      const second = links.nth(1)
      await expect(second).toHaveText('Drugi rozdział')
      await expect(second).toHaveAttribute('href', `#${SECOND_HEADING_ID}`)

      await second.click()

      await expect(details).not.toHaveAttribute('open')
      await expect(page).toHaveURL(new RegExp(`#${SECOND_HEADING_ID}$`))

      const heading = page.locator(`#${SECOND_HEADING_ID}`)
      await expect(heading).toBeFocused()
      await expect(heading).toHaveText('Drugi rozdział')
      await assertHeadingBelowStickyHeader(page, `#${SECOND_HEADING_ID}`)
    })
  }

  test('AC14-N: artykuł bez śródtytułów nie pokazuje pustego spisu', async ({ page }) => {
    await page.goto(postHref(SHORT_ARTICLE_SLUG))
    await expect(page.getByTestId('article-reading')).toBeVisible()
    await expect(page.getByTestId('article-toc')).toHaveCount(0)
    await expect(page.getByText('Spis treści', { exact: true })).toHaveCount(0)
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

test.describe('US14 · Nawigacja w tekście (bez JS)', () => {
  test.use({ javaScriptEnabled: false })

  test('AC14-P: HTML zawiera odnośniki spisu; klik przenosi pod sticky header', async ({
    page,
    request,
  }) => {
    const href = postHref(LONG_ARTICLE_SLUG)
    const response = await request.get(href)
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain('Spis treści')
    expect(html).toContain(`href="#${SECOND_HEADING_ID}"`)
    expect(html).toContain('Drugi rozdział')

    await page.setViewportSize(DESKTOP)
    await page.goto(href)
    await page.getByTestId('article-toc-toggle').click()
    await page.getByRole('link', { name: 'Drugi rozdział', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`#${SECOND_HEADING_ID}$`))
    await assertHeadingBelowStickyHeader(page, `#${SECOND_HEADING_ID}`)

    await page.setViewportSize(MOBILE)
    await page.goto(`${href}#${SECOND_HEADING_ID}`)
    await assertHeadingBelowStickyHeader(page, `#${SECOND_HEADING_ID}`)
  })
})
