import { expect, test, type Page, type TestInfo } from '@playwright/test'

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

type PixelPayload = {
  width: number
  height: number
  data: number[]
}

type DecorationAudit =
  | {
      ok: true
    }
  | {
      ok: false
      problems: string[]
    }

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
      width: rect.width,
      height: rect.height,
      x: rect.x,
      y: rect.y,
    }
  })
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

async function readPortraitPixels(page: Page, testId: string, inset = 1): Promise<PixelPayload> {
  return page.getByTestId(testId).evaluate(async (node, insetPx) => {
    const img = node as HTMLImageElement
    if (!img.complete) await img.decode()
    const rect = img.getBoundingClientRect()
    const dw = Math.floor(rect.width)
    const dh = Math.floor(rect.height)
    const sw = Math.max(1, dw - insetPx * 2)
    const sh = Math.max(1, dh - insetPx * 2)
    const canvas = document.createElement('canvas')
    canvas.width = sw
    canvas.height = sh
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Brak kontekstu canvas')
    ctx.drawImage(img, insetPx, insetPx, sw, sh, 0, 0, sw, sh)
    const { data } = ctx.getImageData(0, 0, sw, sh)
    return { width: sw, height: sh, data: [...data] }
  }, inset)
}

function expectPixelsEqual(a: PixelPayload, b: PixelPayload) {
  expect(a.width).toBe(b.width)
  expect(a.height).toBe(b.height)
  expect(a.data.length).toBe(b.data.length)
  let diffPixels = 0
  for (let i = 0; i < a.data.length; i += 4) {
    if (
      a.data[i] !== b.data[i] ||
      a.data[i + 1] !== b.data[i + 1] ||
      a.data[i + 2] !== b.data[i + 2]
    ) {
      diffPixels += 1
    }
  }
  expect(diffPixels).toBe(0)
}

async function attachPortraitScreenshot(
  page: Page,
  testId: string,
  testInfo: TestInfo,
  label: string,
) {
  const portrait = page.getByTestId(testId)
  const box = await portrait.boundingBox()
  expect(box).not.toBeNull()
  const inset = 1
  const shot = await page.screenshot({
    clip: {
      x: box!.x + inset,
      y: box!.y + inset,
      width: Math.max(1, box!.width - inset * 2),
      height: Math.max(1, box!.height - inset * 2),
    },
  })
  await testInfo.attach(label, { body: shot, contentType: 'image/png' })
  return shot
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
      expect(lightMetrics.filter).toBe('none')
      expect(lightMetrics.opacity).toBe('1')
      expect(lightMetrics.mixBlendMode).toBe('normal')
      expect(lightMetrics.objectFit).toBe('cover')
      expect(lightMetrics.src).toContain('/images/sebastian-portrait.svg')

      const lightAudit = await auditPortraitAncestors(page, testId)
      expect(lightAudit).toEqual({ ok: true })

      const lightPixels = await readPortraitPixels(page, testId)
      await attachPortraitScreenshot(page, testId, testInfo, `${label}-light.png`)

      await toggleToDark(page)

      const darkMetrics = await readPortraitMetrics(page, testId)
      expect(darkMetrics).toEqual(lightMetrics)

      const darkAudit = await auditPortraitAncestors(page, testId)
      expect(darkAudit).toEqual({ ok: true })

      const darkPixels = await readPortraitPixels(page, testId)
      expectPixelsEqual(lightPixels, darkPixels)
      await attachPortraitScreenshot(page, testId, testInfo, `${label}-dark.png`)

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
