import { expect, test, type Page, type TestInfo } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const viewport = { width: 1200, height: 900 }
const portraitViewportWidths = [320, 390, 768, 1200, 1440] as const
/** Wewnętrzny margines porównania PNG portretu (12px promień + antyaliasing). */
const SCREENSHOT_INSET = 14

type PortraitMetrics = {
  src: string
  filter: string
  opacity: string
  mixBlendMode: string
  objectFit: string
  objectPosition: string
  borderRadius: string
  width: number
  height: number
  x: number
  y: number
}

type DecorationAudit =
  | {
      ok: true
    }
  | {
      ok: false
      problems: string[]
    }

type PngCompareResult =
  | {
      ok: false
      reason: 'size-mismatch'
      light: { w: number; h: number }
      dark: { w: number; h: number }
    }
  | { ok: true; diffPixels: number; innerW: number; innerH: number }

async function scrollDeep(page: Page) {
  await page.waitForSelector('main')
  await page.evaluate(() => {
    const main = document.querySelector('main')
    if (!main) throw new Error('Brak elementu main')
    let spacer = main.querySelector<HTMLElement>('[data-test-scroll-spacer]')
    if (!spacer) {
      spacer = document.createElement('div')
      spacer.dataset.testScrollSpacer = 'true'
      spacer.setAttribute('aria-hidden', 'true')
      spacer.style.height = '120vh'
      spacer.style.width = '1px'
      main.appendChild(spacer)
    }
    void spacer.offsetHeight
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
  await expect
    .poll(async () => page.evaluate(() => window.scrollY), { timeout: 10_000 })
    .toBeGreaterThan(400)
}

async function readPortraitMetrics(page: Page, testId: string): Promise<PortraitMetrics> {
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
      objectPosition: style.objectPosition,
      borderRadius: style.borderRadius,
      width: rect.width,
      height: rect.height,
      x: rect.x,
      y: rect.y,
    }
  })
}

function expectSquarePortrait(metrics: PortraitMetrics) {
  expect(Math.abs(metrics.width - metrics.height)).toBeLessThanOrEqual(2)
}

async function auditPortraitAncestors(page: Page, testId: string): Promise<DecorationAudit> {
  return page.getByTestId(testId).evaluate((img) => {
    const problems: string[] = []

    const inspectNode = (style: CSSStyleDeclaration, label: string, skipBackground: boolean) => {
      if (style.filter !== 'none') problems.push(`${label}: filter=${style.filter}`)
      if (style.opacity !== '1') problems.push(`${label}: opacity=${style.opacity}`)
      if (style.mixBlendMode !== 'normal') {
        problems.push(`${label}: mix-blend-mode=${style.mixBlendMode}`)
      }
      if (skipBackground) return
      const bgImage = style.backgroundImage
      if (bgImage !== 'none' && bgImage !== '') {
        problems.push(`${label}: background-image=${bgImage}`)
      }
      const bg = style.backgroundColor
      if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' && bg !== 'none' && bg !== '') {
        problems.push(`${label}: background-color=${bg}`)
      }
    }

    inspectNode(getComputedStyle(img as HTMLImageElement), 'img', false)
    let el: Element | null = img.parentElement
    while (el) {
      const tag = el.tagName.toLowerCase()
      const skipBackground = tag === 'html' || tag === 'body'
      inspectNode(getComputedStyle(el), tag, skipBackground)
      inspectNode(getComputedStyle(el, '::before'), `${tag}::before`, false)
      inspectNode(getComputedStyle(el, '::after'), `${tag}::after`, false)
      el = el.parentElement
    }
    return problems.length === 0 ? { ok: true } : { ok: false, problems }
  })
}

async function capturePortraitScreenshot(page: Page, testId: string): Promise<Buffer> {
  const portrait = page.getByTestId(testId)
  await expect(portrait).toBeVisible()
  return portrait.screenshot()
}

async function compareRenderedPortraitPngs(page: Page, light: Buffer, dark: Buffer) {
  const result: PngCompareResult = await page.evaluate(
    async ({ lightB64, darkB64, insetPx }) => {
      function loadPng(dataUrl: string): Promise<ImageData> {
        return new Promise((resolve, reject) => {
          const image = new Image()
          image.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth
            canvas.height = image.naturalHeight
            const ctx = canvas.getContext('2d')
            if (!ctx) {
              reject(new Error('Brak kontekstu canvas'))
              return
            }
            ctx.drawImage(image, 0, 0)
            resolve(ctx.getImageData(0, 0, canvas.width, canvas.height))
          }
          image.onerror = () => reject(new Error('Nie udało się wczytać PNG'))
          image.src = dataUrl
        })
      }

      const [lightData, darkData] = await Promise.all([
        loadPng(`data:image/png;base64,${lightB64}`),
        loadPng(`data:image/png;base64,${darkB64}`),
      ])

      if (lightData.width !== darkData.width || lightData.height !== darkData.height) {
        return {
          ok: false as const,
          reason: 'size-mismatch' as const,
          light: { w: lightData.width, h: lightData.height },
          dark: { w: darkData.width, h: darkData.height },
        }
      }

      const w = lightData.width
      const h = lightData.height
      const innerW = Math.max(1, w - insetPx * 2)
      const innerH = Math.max(1, h - insetPx * 2)
      let diffPixels = 0
      for (let row = insetPx; row < insetPx + innerH; row += 1) {
        for (let col = insetPx; col < insetPx + innerW; col += 1) {
          const i = (row * w + col) * 4
          if (
            lightData.data[i] !== darkData.data[i] ||
            lightData.data[i + 1] !== darkData.data[i + 1] ||
            lightData.data[i + 2] !== darkData.data[i + 2] ||
            lightData.data[i + 3] !== darkData.data[i + 3]
          ) {
            diffPixels += 1
          }
        }
      }

      return { ok: true as const, diffPixels, innerW, innerH }
    },
    {
      lightB64: light.toString('base64'),
      darkB64: dark.toString('base64'),
      insetPx: SCREENSHOT_INSET,
    },
  )

  expect(result.ok).toBe(true)
  if (result.ok) {
    expect(result.diffPixels).toBe(0)
  }
}

async function attachPortraitBuffer(testInfo: TestInfo, label: string, body: Buffer) {
  await testInfo.attach(label, { body, contentType: 'image/png' })
}

async function readTheme(page: Page) {
  return page.evaluate(() => ({
    theme: document.documentElement.dataset.theme ?? 'light',
    pageBg: getComputedStyle(document.body).backgroundColor,
    headingFont: getComputedStyle(document.querySelector('main h1') ?? document.body).fontFamily,
    bodyFont: getComputedStyle(document.body).fontFamily,
  }))
}

async function toggleToDark(page: Page) {
  const button = page.getByRole('button', { name: 'Włącz tryb ciemny' })
  await button.evaluate((node) => (node as HTMLButtonElement).click())
  await expect.poll(async () => (await readTheme(page)).theme).toBe('dark')
}

test.describe('US06 motyw i typografia', () => {
  test('portrety hero i biogramu mają kadr ~1:1 na szerokościach granicznych', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('zakrzewski-theme', 'light')
    })

    for (const width of portraitViewportWidths) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/', '/o-mnie'] as const) {
        const testId = path === '/' ? 'hero-portrait' : 'about-portrait'
        await page.goto(path)
        expectSquarePortrait(await readPortraitMetrics(page, testId))
      }
    }
  })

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
    expect(dark.bodyFont.toLowerCase()).toContain('inter')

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
    await scrollDeep(page)
    const beforeUrl = page.url()
    const beforeScroll = await page.evaluate(() => window.scrollY)

    await toggleToDark(page)
    expect(page.url()).toBe(beforeUrl)
    const afterScroll = await page.evaluate(() => window.scrollY)
    expect(Math.abs(afterScroll - beforeScroll)).toBeLessThan(4)
    expect(await readTheme(page)).toMatchObject({ theme: 'dark' })

    await page.goto('/artykuly/przykladowy-wpis')
    await scrollDeep(page)
    const articleUrl = page.url()
    const articleScroll = await page.evaluate(() => window.scrollY)
    await page
      .getByRole('button', { name: 'Włącz tryb ciemny' })
      .evaluate((node) => (node as HTMLButtonElement).click())
    expect(page.url()).toBe(articleUrl)
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - articleScroll)).toBeLessThan(4)
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
  })

  test('AC06-B portrety na starcie i w biogramie pozostają identyczne po przełączeniu motywu', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.addInitScript(() => {
      localStorage.setItem('zakrzewski-theme', 'light')
    })

    for (const { path, testId, label } of [
      { path: '/', testId: 'hero-portrait', label: 'hero' },
      { path: '/o-mnie', testId: 'about-portrait', label: 'about' },
    ]) {
      await page.goto(path)
      const lightMetrics = await readPortraitMetrics(page, testId)
      expectSquarePortrait(lightMetrics)
      expect(lightMetrics.filter).toBe('none')
      expect(lightMetrics.opacity).toBe('1')
      expect(lightMetrics.mixBlendMode).toBe('normal')
      expect(lightMetrics.objectFit).toBe('cover')
      expect(lightMetrics.src).toContain('/images/sebastian-portrait.webp')
      expect(lightMetrics.objectPosition).toBe('50% 0%')
      expect(lightMetrics.borderRadius).toBe('12px')

      const lightAudit = await auditPortraitAncestors(page, testId)
      expect(lightAudit).toEqual({ ok: true })

      const lightShot = await capturePortraitScreenshot(page, testId)
      await attachPortraitBuffer(testInfo, `${label}-light.png`, lightShot)

      await toggleToDark(page)

      const darkMetrics = await readPortraitMetrics(page, testId)
      expect(darkMetrics).toEqual(lightMetrics)

      const darkAudit = await auditPortraitAncestors(page, testId)
      expect(darkAudit).toEqual({ ok: true })

      const darkShot = await capturePortraitScreenshot(page, testId)
      await compareRenderedPortraitPngs(page, lightShot, darkShot)
      await attachPortraitBuffer(testInfo, `${label}-dark.png`, darkShot)

      await page.getByRole('button', { name: 'Włącz tryb jasny' }).evaluate((node) => {
        ;(node as HTMLButtonElement).click()
      })
    }

    await page.goto('/')
    const heroSrc = (await readPortraitMetrics(page, 'hero-portrait')).src
    await page.goto('/o-mnie')
    const aboutSrc = (await readPortraitMetrics(page, 'about-portrait')).src
    expect(heroSrc).toBe(aboutSrc)
  })
})
