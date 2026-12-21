import { expect, test } from '@playwright/test'

test.describe('Home · Najnowsze artykuły vs makieta', () => {
  test('siatka 1+2, odstęp 7% i meta nad tytułem przy 1440 px', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 })
    await page.goto('/')

    const section = page.getByTestId('home-latest-posts')
    const header = section.locator('div').first()
    const grid = section.locator('[data-layout="1+2"]')
    const featured = page.getByTestId('home-featured-card')
    const secondary = page.getByTestId('home-secondary-cards')
    const featuredCover = featured.getByTestId('article-card-cover')
    const cards = secondary.getByTestId('article-card')

    const headerStyle = await header.evaluate((node) => {
      const style = getComputedStyle(node)
      return {
        display: style.display,
        alignItems: style.alignItems,
        justifyContent: style.justifyContent,
        marginBottom: style.marginBottom,
      }
    })
    expect(headerStyle).toEqual({
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginBottom: '32px',
    })

    const gridStyle = await grid.evaluate((node) => {
      const style = getComputedStyle(node)
      return {
        columns: style.gridTemplateColumns,
        gap: style.columnGap,
        alignItems: style.alignItems,
      }
    })
    expect(gridStyle.alignItems).toBe('start')
    const gridBox = await grid.boundingBox()
    expect(gridBox).not.toBeNull()
    const [featuredCol, secondaryCol] = gridStyle.columns
      .split(' ')
      .map((value) => parseFloat(value))
    expect(featuredCol / gridBox!.width).toBeGreaterThan(0.51)
    expect(featuredCol / gridBox!.width).toBeLessThan(0.53)
    expect(secondaryCol / gridBox!.width).toBeGreaterThan(0.43)
    expect(secondaryCol / gridBox!.width).toBeLessThan(0.45)

    const featuredBox = await featured.boundingBox()
    const secondaryBox = await secondary.boundingBox()
    const coverBox = await featuredCover.boundingBox()
    const firstCard = await cards.nth(0).boundingBox()
    const secondCard = await cards.nth(1).boundingBox()
    expect(featuredBox).not.toBeNull()
    expect(secondaryBox).not.toBeNull()
    expect(coverBox).not.toBeNull()
    expect(firstCard).not.toBeNull()
    expect(secondCard).not.toBeNull()

    expect(Math.abs(firstCard!.y - coverBox!.y)).toBeLessThan(2)
    const expectedGap = secondaryBox!.width * 0.07
    const actualGap = secondCard!.y - (firstCard!.y + firstCard!.height)
    expect(Math.abs(actualGap - expectedGap)).toBeLessThan(2)
    expect(secondaryBox!.height).toBeLessThan(featuredBox!.height + 80)

    const featuredMeta = featured.locator('p').first()
    const featuredTitle = featured.locator('h2')
    await expect(featuredMeta).toContainText('min czytania')
    const metaBox = await featuredMeta.boundingBox()
    const titleBox = await featuredTitle.boundingBox()
    expect(metaBox!.y).toBeGreaterThan(coverBox!.y + coverBox!.height)
    expect(metaBox!.y - (coverBox!.y + coverBox!.height)).toBeGreaterThan(16)
    expect(metaBox!.y - (coverBox!.y + coverBox!.height)).toBeLessThan(24)
    expect(titleBox!.y).toBeGreaterThan(metaBox!.y)

    const featuredTitleSize = await featuredTitle.evaluate((node) =>
      parseFloat(getComputedStyle(node).fontSize),
    )
    expect(featuredTitleSize).toBeGreaterThan(40)
    expect(featuredTitleSize).toBeLessThan(43)

    const secondaryMeta = cards.nth(0).locator('p').first()
    await expect(secondaryMeta).toContainText('min')
    const secondaryTitle = cards.nth(0).locator('h2')
    const secondaryMetaBox = await secondaryMeta.boundingBox()
    const secondaryTitleBox = await secondaryTitle.boundingBox()
    expect(secondaryTitleBox!.y).toBeGreaterThan(secondaryMetaBox!.y)
  })

  test('telefon składa karty i zmniejsza margines nagłówka', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.goto('/')

    const header = page.getByTestId('home-latest-posts').locator('div').first()
    const featured = page.getByTestId('home-featured-card')
    const secondary = page.getByTestId('home-secondary-cards')
    const marginBottom = await header.evaluate((node) => getComputedStyle(node).marginBottom)
    expect(marginBottom).toBe('20.8px')

    const featuredBox = await featured.boundingBox()
    const secondaryBox = await secondary.boundingBox()
    expect(featuredBox!.y + featuredBox!.height).toBeLessThanOrEqual(secondaryBox!.y + 1)
    const featuredMargin = await featured.evaluate((node) => getComputedStyle(node).marginBottom)
    expect(featuredMargin).toBe('32px')
  })
})
