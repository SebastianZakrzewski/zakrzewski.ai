import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const viewport = { width: 1200, height: 900 }

type PortraitMetrics = {
  src: string
  filter: string
  opacity: string
  mixBlendMode: string
  objectFit: string
  width: number
  height: number
  x: number
  y: number
}

async function readPortraitMetrics(
  page: import('@playwright/test').Page,
  testId: string,
): Promise<PortraitMetrics> {
  const handle = page.getByTestId(testId)
  await expect(handle).toBeVisible()
  return handle.evaluate((img) => {
    const element = img as HTMLImageElement
    const style = getComputedStyle(element)
    const rect = element.getBoundingClientRect()
    return {
      src: element.currentSrc || element.src,
      filter: style.filter,
      opacity: style.opacity,
      mixBlendMode: style.mixBlendMode,
      objectFit: style.objectFit,
      width: rect.width,
      height: rect.height,
      x: rect.x,
      y: rect.y,
    }
  })
}

async function readTheme(page: import('@playwright/test').Page) {
  return page.evaluate(() => ({
    theme: document.documentElement.dataset.theme ?? 'light',
    pageBg: getComputedStyle(document.body).backgroundColor,
    headingFont: getComputedStyle(document.querySelector('main h1') ?? document.body).fontFamily,
    bodyFont: getComputedStyle(document.body).fontFamily,
  }))
}

async function toggleToDark(page: import('@playwright/test').Page) {
  const button = page.getByRole('button', { name: 'Włącz tryb ciemny' })
  await button.evaluate((node) => (node as HTMLButtonElement).click())
  await expect.poll(async () => (await readTheme(page)).theme).toBe('dark')
}

test.describe('US06 motyw i typografia', () => {
  test('AC06-P zapamiętuje ciemny motyw i stosuje tokeny oraz fonty', async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('theme-test-cleared')) {
        localStorage.clear()
        sessionStorage.setItem('theme-test-cleared', '1')
      }
    })
    await page.goto('/')
    await expect.poll(async () => (await readTheme(page)).theme).toBe('light')

    await toggleToDark(page)
    const dark = await readTheme(page)
    expect(dark.pageBg).toBe('rgb(0, 0, 0)')
    expect(dark.headingFont.toLowerCase()).toContain('playfair display')
    expect(dark.bodyFont.toLowerCase()).toContain('lora')

    await page.reload()
    await page.waitForLoadState('domcontentloaded')
    const afterReload = await readTheme(page)
    expect(afterReload.theme).toBe('dark')
    expect(afterReload.pageBg).toBe('rgb(0, 0, 0)')
    expect(await page.evaluate(() => localStorage.getItem('zakrzewski-theme'))).toBe('dark')
  })

  test('AC06-N zmienia motyw przy zablokowanym zapisie bez utraty filtrów i przewijania', async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.addInitScript(() => {
      const deny = () => {
        throw new DOMException('blocked', 'SecurityError')
      }
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get: () => ({
          get length() {
            return 0
          },
          clear: deny,
          getItem: deny,
          key: deny,
          removeItem: deny,
          setItem: deny,
        }),
      })
    })

    await page.goto('/artykuly?kategoria=ai&format=essay')
    await page.locator('[data-testid="archive-scroll-anchor"]').scrollIntoViewIfNeeded()
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(400)
    const beforeUrl = page.url()
    const beforeScroll = await page.evaluate(() => window.scrollY)

    await toggleToDark(page)
    expect(page.url()).toBe(beforeUrl)
    const afterScroll = await page.evaluate(() => window.scrollY)
    expect(Math.abs(afterScroll - beforeScroll)).toBeLessThan(4)
    expect(await readTheme(page)).toMatchObject({ theme: 'dark' })

    await page.goto('/artykuly/przykladowy-wpis')
    await page.locator('[data-testid="article-scroll-anchor"]').scrollIntoViewIfNeeded()
    const articleUrl = page.url()
    const articleScroll = await page.evaluate(() => window.scrollY)
    await page
      .getByRole('button', { name: 'Włącz tryb ciemny' })
      .evaluate((node) => (node as HTMLButtonElement).click())
    expect(page.url()).toBe(articleUrl)
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - articleScroll)).toBeLessThan(4)
  })

  test('AC06-B portrety na starcie i w biogramie pozostają identyczne po przełączeniu motywu', async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.addInitScript(() => {
      localStorage.setItem('zakrzewski-theme', 'light')
    })

    for (const path of ['/', '/o-mnie'] as const) {
      const testId = path === '/' ? 'hero-portrait' : 'about-portrait'
      await page.goto(path)
      const lightMetrics = await readPortraitMetrics(page, testId)
      expect(lightMetrics.filter).toBe('none')
      expect(lightMetrics.opacity).toBe('1')
      expect(lightMetrics.mixBlendMode).toBe('normal')
      expect(lightMetrics.src).toContain('/images/sebastian-portrait.svg')

      await toggleToDark(page)
      const darkMetrics = await readPortraitMetrics(page, testId)
      expect(darkMetrics).toEqual(lightMetrics)

      await page.getByRole('button', { name: 'Włącz tryb jasny' }).click()
    }

    await page.goto('/')
    const heroSrc = (await readPortraitMetrics(page, 'hero-portrait')).src
    await page.goto('/o-mnie')
    const aboutSrc = (await readPortraitMetrics(page, 'about-portrait')).src
    expect(heroSrc).toBe(aboutSrc)
  })
})
