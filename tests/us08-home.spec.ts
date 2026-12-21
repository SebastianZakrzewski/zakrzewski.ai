import { expect, test, type Page, type TestInfo } from '@playwright/test'

const TAGLINE = 'Zrozumieć AI. Zrozumieć przyszłość.'
const PUBLIC_SLUGS = ['publikacja-gamma', 'publikacja-beta', 'publikacja-alfa'] as const
const DRAFT_SLUG = 'testowy-szkic'
/** Wewnętrzny margines porównania PNG portretu (12px promień + antyaliasing). */
const SCREENSHOT_INSET = 14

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

async function auditPortraitAncestors(page: Page, testId: string) {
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
    return problems.length === 0 ? { ok: true as const } : { ok: false as const, problems }
  })
}

async function capturePortraitScreenshot(page: Page, testId: string): Promise<Buffer> {
  const portrait = page.getByTestId(testId)
  await expect(portrait).toBeVisible()
  return portrait.screenshot()
}

async function compareRenderedPortraitPngs(page: Page, light: Buffer, dark: Buffer) {
  const result = await page.evaluate(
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

async function toggleToDark(page: Page) {
  const button = page.getByRole('button', { name: 'Włącz tryb ciemny' })
  await button.evaluate((node) => (node as HTMLButtonElement).click())
  await expect
    .poll(async () => page.evaluate(() => document.documentElement.dataset.theme))
    .toBe('dark')
}

async function expectOnePlusTwoLayout(page: Page, wide: boolean) {
  const featured = page.getByTestId('home-featured-card')
  const secondary = page.getByTestId('home-secondary-cards')
  await expect(featured).toBeVisible()
  await expect(secondary).toBeVisible()

  const featuredBox = await featured.boundingBox()
  const secondaryBox = await secondary.boundingBox()
  expect(featuredBox).not.toBeNull()
  expect(secondaryBox).not.toBeNull()

  const cards = page.getByTestId('article-card')
  await expect(cards).toHaveCount(3)

  if (wide) {
    expect(featuredBox!.x + featuredBox!.width).toBeLessThanOrEqual(secondaryBox!.x + 1)
    expect(featuredBox!.height).toBeGreaterThan(secondaryBox!.height * 0.55)
  } else {
    expect(featuredBox!.y + featuredBox!.height).toBeLessThanOrEqual(secondaryBox!.y + 1)
    expect(Math.abs(featuredBox!.width - secondaryBox!.width)).toBeLessThan(8)
  }
}

async function expectHorizontalSecondaryCards(page: Page) {
  const cards = page.locator('[data-testid="home-secondary-cards"] [data-testid="article-card"]')
  await expect(cards).toHaveCount(2)
  for (const card of await cards.all()) {
    const media = card.getByTestId('article-card-cover')
    const title = card.locator('h2')
    const mediaBox = await media.boundingBox()
    const titleBox = await title.boundingBox()
    const cardBox = await card.boundingBox()
    expect(mediaBox).not.toBeNull()
    expect(titleBox).not.toBeNull()
    expect(cardBox).not.toBeNull()
    expect(mediaBox!.x + mediaBox!.width).toBeLessThanOrEqual(titleBox!.x + 2)
    const mediaShare = mediaBox!.width / cardBox!.width
    expect(mediaShare).toBeGreaterThan(0.35)
    expect(mediaShare).toBeLessThan(0.55)
  }
}

async function expectHeroPillCtas(page: Page) {
  for (const testId of ['hero-cta-articles', 'hero-cta-about'] as const) {
    const cta = page.getByTestId(testId)
    const box = await cta.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeGreaterThanOrEqual(44)
    expect(box!.height).toBeLessThanOrEqual(56)
    const radius = await cta.evaluate((node) => parseFloat(getComputedStyle(node).borderRadius))
    expect(radius).toBeGreaterThanOrEqual(999)
  }
}

async function collectHomeCardSlugs(page: Page): Promise<string[]> {
  return page
    .getByTestId('article-card')
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-slug')).filter((slug): slug is string => !!slug),
    )
}

test.describe('US08 · Strona główna', () => {
  test('AC08-P: hero, CTA i układ 1+2 dla trzech publikacji', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 900 })
    await page.goto('/')

    await expect(page.getByText('Sebastian Zakrzewski', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: TAGLINE })).toBeVisible()
    await expect(page.getByTestId('hero-portrait')).toBeVisible()

    const articlesCta = page.getByTestId('hero-cta-articles')
    const aboutCta = page.getByTestId('hero-cta-about')
    await expect(articlesCta).toHaveAttribute('href', '/artykuly')
    await expect(aboutCta).toHaveAttribute('href', '/o-mnie')

    await expectOnePlusTwoLayout(page, true)
    await expectHorizontalSecondaryCards(page)
    await expectHeroPillCtas(page)

    const archiveLink = page
      .getByTestId('home-latest-posts')
      .getByRole('link', { name: 'Wszystkie artykuły' })
    await expect(archiveLink).toHaveAttribute('href', '/artykuly')
    await expect(archiveLink).toHaveText('Wszystkie artykuły →')

    const slugs = await collectHomeCardSlugs(page)
    expect(new Set(slugs).size).toBe(3)
    expect(slugs[0]).toBe(PUBLIC_SLUGS[0])
    expect(slugs).toEqual([...PUBLIC_SLUGS])
  })

  test('AC08-N: nowszy szkic nie wypiera trzech publicznych slugów', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('home-latest-posts')).toBeVisible()

    const slugs = await collectHomeCardSlugs(page)
    expect(slugs).toHaveLength(3)
    expect(new Set(slugs).size).toBe(3)
    expect(slugs).not.toContain(DRAFT_SLUG)
    expect(slugs).toEqual([...PUBLIC_SLUGS])

    await page.reload()
    const afterReload = await collectHomeCardSlugs(page)
    expect(afterReload).toEqual(slugs)
  })

  test('AC08-B: próg 760/761 px dla portretu i pełnego hasła', async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 900 })
    await page.goto('/')

    const tagline = page.getByRole('heading', { level: 1, name: TAGLINE })
    await expect(tagline).toBeVisible()
    const taglineOverflow = await tagline.evaluate((node) => {
      const el = node as HTMLElement
      return {
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        text: el.textContent ?? '',
      }
    })
    expect(taglineOverflow.text).toBe(TAGLINE)
    expect(taglineOverflow.scrollWidth).toBeLessThanOrEqual(taglineOverflow.clientWidth + 1)

    const actions = page.getByTestId('hero-actions')
    const portrait = page.getByTestId('hero-portrait')
    const narrowPortrait = await portrait.boundingBox()
    const narrowActions = await actions.boundingBox()
    expect(narrowPortrait).not.toBeNull()
    expect(narrowActions).not.toBeNull()
    expect(narrowPortrait!.y).toBeGreaterThan(narrowActions!.y)

    await page.setViewportSize({ width: 761, height: 900 })
    const widePortrait = await portrait.boundingBox()
    const wideActions = await actions.boundingBox()
    expect(widePortrait).not.toBeNull()
    expect(wideActions).not.toBeNull()
    expect(widePortrait!.y).toBeLessThan(wideActions!.y + wideActions!.height)
    expect(widePortrait!.x).toBeGreaterThan(wideActions!.x)

    const wideTaglineOverflow = await tagline.evaluate((node) => {
      const el = node as HTMLElement
      return el.scrollWidth <= el.clientWidth + 1
    })
    expect(wideTaglineOverflow).toBe(true)
  })

  test.describe('motyw ciemny hero', () => {
    test.use({ javaScriptEnabled: true })

    test('portret hero bez filtrów i z identycznym renderem w obu motywach', async ({
      page,
    }, testInfo: TestInfo) => {
      await page.setViewportSize({ width: 1200, height: 900 })
      await page.addInitScript(() => {
        localStorage.setItem('zakrzewski-theme', 'light')
      })
      await page.goto('/')

      const lightMetrics = await readPortraitMetrics(page, 'hero-portrait')
      expect(lightMetrics.filter).toBe('none')
      expect(lightMetrics.opacity).toBe('1')
      expect(lightMetrics.mixBlendMode).toBe('normal')
      expect(await auditPortraitAncestors(page, 'hero-portrait')).toEqual({ ok: true })

      const lightShot = await capturePortraitScreenshot(page, 'hero-portrait')
      await testInfo.attach('hero-light.png', { body: lightShot, contentType: 'image/png' })

      await toggleToDark(page)

      const darkMetrics = await readPortraitMetrics(page, 'hero-portrait')
      expect(darkMetrics).toEqual(lightMetrics)
      expect(await auditPortraitAncestors(page, 'hero-portrait')).toEqual({ ok: true })

      const darkShot = await capturePortraitScreenshot(page, 'hero-portrait')
      await compareRenderedPortraitPngs(page, lightShot, darkShot)
      await testInfo.attach('hero-dark.png', { body: darkShot, contentType: 'image/png' })
    })
  })
})
