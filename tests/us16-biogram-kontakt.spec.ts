import { expect, test } from '@playwright/test'
import { authorProfile } from '../src/features/about/author-profile.ts'
import { postHref } from '../src/features/content/post-href.ts'

test.describe('US16 · Biogram i kontakt', () => {
  test('AC16-P: z podpisu w artykule do „Napisz do mnie” z kontaktem i projektami', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: true,
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const page = await context.newPage()

    const articleUrl = postHref('publikacja-alfa')
    await page.goto(articleUrl)
    await page.getByTestId('article-byline').getByRole('link').click()
    await expect(page).toHaveURL('/o-mnie')

    await page.getByTestId('about-write-link').click()
    await expect(page).toHaveURL(/\/o-mnie#kontakt$/)

    const contactHeading = page.getByRole('heading', { level: 2, name: 'Kontakt' })
    await expect(contactHeading).toBeVisible()
    await expect(page.getByTestId('about-sellgenius')).toContainText('SellGenius')
    await expect(page.getByTestId('about-settia')).toContainText('Settia AI')

    const mailto = page.getByTestId('about-contact-email').getByRole('link')
    await expect(mailto).toHaveText(authorProfile.email)
    await expect(mailto).toHaveAttribute('href', `mailto:${authorProfile.email}`)

    await page.getByTestId('about-contact-copy').click()
    await expect
      .poll(async () => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(authorProfile.email)
    await expect(page.getByText('Skopiowano')).toBeVisible()

    await context.close()
  })

  test('AC16-N: biogram i stopka bez pustych odnośników i niedokończonej sekcji społecznościowej', async ({
    page,
  }) => {
    await page.goto('/o-mnie')
    const badHrefs = await page.locator('a[href=""], a[href="#"]').count()
    expect(badHrefs).toBe(0)

    await expect(page.getByRole('link', { name: 'Instagram' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'GitHub' })).toHaveCount(0)
    await expect(page.getByTestId('about-social-links').getByRole('link')).toHaveCount(1)

    const footer = page.getByTestId('site-footer')
    await expect(footer).toBeVisible()
    expect(await footer.locator('a[href=""], a[href="#"]').count()).toBe(0)
    await expect(footer.getByRole('link', { name: 'Instagram' })).toHaveCount(0)
  })

  const contactHashViewports = [
    { width: 320, height: 640 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1200, height: 900 },
  ] as const

  for (const viewport of contactHashViewports) {
    test(`AC16-B: ${viewport.width}px — #kontakt po odświeżeniu bez JS`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto('/o-mnie#kontakt')
      await page.reload()

      const heading = page.getByRole('heading', { level: 2, name: 'Kontakt' })
      await expect(heading).toBeVisible()

      const headerBottom = await page
        .locator('body > header')
        .first()
        .evaluate((node) => node.getBoundingClientRect().bottom)
      const headingTop = await heading.evaluate((node) => node.getBoundingClientRect().top)
      expect(headingTop).toBeGreaterThanOrEqual(headerBottom)

      const emailLink = page.getByTestId('about-contact-email').getByRole('link')
      const fits = await emailLink.evaluate((node) => {
        const el = node as HTMLElement
        return el.scrollWidth <= el.clientWidth + 1
      })
      expect(fits).toBe(true)

      const bodyWidth = await page.locator('body').evaluate((node) => node.scrollWidth)
      expect(bodyWidth).toBeLessThanOrEqual(viewport.width)
    })
  }
})

test.describe('US16 · portret w ciemnym motywie', () => {
  test.use({ javaScriptEnabled: true })

  test('AC16 · N08: portret na /o-mnie bez filtrów w ciemnym motywie', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 })
    await page.addInitScript(() => {
      localStorage.setItem('zakrzewski-theme', 'light')
    })
    await page.goto('/o-mnie')

    const readMetrics = async () =>
      page.getByTestId('about-portrait').evaluate((img) => {
        const element = img as HTMLImageElement
        const style = getComputedStyle(element)
        return {
          filter: style.filter,
          opacity: style.opacity,
          mixBlendMode: style.mixBlendMode,
          src: element.currentSrc || element.src,
        }
      })

    const light = await readMetrics()
    expect(light.filter).toBe('none')
    expect(light.opacity).toBe('1')
    expect(light.mixBlendMode).toBe('normal')

    await page.getByRole('button', { name: 'Włącz tryb ciemny' }).click()
    const dark = await readMetrics()
    expect(dark).toEqual(light)
  })
})
