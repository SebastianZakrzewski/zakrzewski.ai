import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import {
  gateFromAxeViolations,
  gateFromContrastSamples,
  gateFromFocusTrapMarkup,
  us24PositiveSignOff,
} from '../src/features/accessibility/audit-gate.ts'
import { prepareCatalogServer } from './helpers/catalog-isolated-server.ts'
import {
  assertContrastSamples,
  assertFocusVisibleOutline,
  assertLandmarks,
  assertNoHorizontalOverflow,
  assertTypographyFonts,
  countArchiveGridColumns,
  formatAxeFailures,
  measureContainerAndReadingWidths,
  measureIconControlSizes,
  readPageTheme,
  runWcagAxeAudit,
  sampleKeyContrastPairs,
  themeInitScript,
  US24_BOUNDARY_WIDTHS,
  US24_PUBLIC_ROUTES,
  type ThemeMode,
} from './helpers/us24-accessibility.ts'

test.use({ javaScriptEnabled: true })

const TAGLINE = 'Zrozumieć AI. Zrozumieć przyszłość.'
const THEMES: ThemeMode[] = ['light', 'dark']
const PORTRAIT_PNG_INSET = 2

type PortraitMetrics = {
  src: string
  filter: string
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
      width: rect.width,
      height: rect.height,
      x: rect.x,
      y: rect.y,
    }
  })
}

async function comparePortraitLightDark(
  page: Page,
  _path: string,
  testId: string,
  testInfo: TestInfo,
) {
  await expect.poll(() => readPageTheme(page)).toBe('light')
  const light = await readPortraitMetrics(page, testId)
  expect(light.filter).toBe('none')
  expect(light.src).toContain('/images/sebastian-portrait.svg')
  const lightShot = await page.getByTestId(testId).screenshot()

  await page.getByRole('button', { name: 'Włącz tryb ciemny' }).click()
  await expect.poll(() => readPageTheme(page)).toBe('dark')
  const dark = await readPortraitMetrics(page, testId)
  expect(dark.src).toBe(light.src)
  expect(dark.filter).toBe(light.filter)
  expect(dark.width).toBeCloseTo(light.width, 0)
  expect(dark.height).toBeCloseTo(light.height, 0)

  const darkShot = await page.getByTestId(testId).screenshot()
  await testInfo.attach(`${testId}-light`, { body: lightShot, contentType: 'image/png' })
  await testInfo.attach(`${testId}-dark`, { body: darkShot, contentType: 'image/png' })

  const diffPixels = await page.evaluate(
    async ({ lightB64, darkB64, insetPx }) => {
      function load(dataUrl: string): Promise<ImageData> {
        return new Promise((resolve, reject) => {
          const image = new Image()
          image.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth
            canvas.height = image.naturalHeight
            const ctx = canvas.getContext('2d')
            if (!ctx) reject(new Error('brak ctx'))
            else {
              ctx.drawImage(image, 0, 0)
              resolve(ctx.getImageData(0, 0, canvas.width, canvas.height))
            }
          }
          image.onerror = () => reject(new Error('load'))
          image.src = dataUrl
        })
      }
      const [a, b] = await Promise.all([
        load(`data:image/png;base64,${lightB64}`),
        load(`data:image/png;base64,${darkB64}`),
      ])
      const w = a.width
      const h = a.height
      const innerW = Math.max(1, w - insetPx * 2)
      const innerH = Math.max(1, h - insetPx * 2)
      let diff = 0
      for (let row = insetPx; row < insetPx + innerH; row += 1) {
        for (let col = insetPx; col < insetPx + innerW; col += 1) {
          const i = (row * w + col) * 4
          if (
            a.data[i] !== b.data[i] ||
            a.data[i + 1] !== b.data[i + 1] ||
            a.data[i + 2] !== b.data[i + 2] ||
            a.data[i + 3] !== b.data[i + 3]
          ) {
            diff += 1
          }
        }
      }
      return diff
    },
    {
      lightB64: lightShot.toString('base64'),
      darkB64: darkShot.toString('base64'),
      insetPx: PORTRAIT_PNG_INSET,
    },
  )
  expect(diffPixels).toBe(0)
}

test.describe('US24 · Dostępność i układ', () => {
  test.describe('AC24-P · N01 WCAG 2.2 A/AA', () => {
    for (const theme of THEMES) {
      for (const route of US24_PUBLIC_ROUTES) {
        test(`axe ${theme} ${route}`, async ({ page }) => {
          await themeInitScript(page, theme)
          await page.setViewportSize({ width: 1200, height: 900 })
          const response = await page.goto(route)
          if (route.includes('404')) {
            expect(response?.status()).toBe(404)
          } else {
            expect(response?.ok()).toBeTruthy()
          }
          await expect.poll(() => readPageTheme(page)).toBe(theme)
          const gate = await runWcagAxeAudit(page)
          expect(gate.ok, formatAxeFailures(gate)).toBe(true)
        })
      }
    }
  })

  test.describe('AC24-P · N02 klawiatura i struktura', () => {
    test('skip link, landmarky i fokus na 404', async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 820 })
      await page.goto('/nie-istnieje-404')
      await assertLandmarks(page)
      await assertFocusVisibleOutline(page)
      const skip = page.getByRole('link', { name: 'Przejdź do treści' })
      await skip.focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#tresc')).toBeFocused()
    })

    test('menu mobilne: Escape i przywrócenie fokusu (T01)', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 820 })
      await page.goto('/artykuly/publikacja-alfa')
      const open = page.getByRole('button', { name: 'Otwórz menu' })
      await open.click()
      await page.keyboard.press('Escape')
      await expect(open).toBeFocused()
    })

    test('Spotlight: otwarcie, Escape i fokus (T03/T04)', async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 820 })
      await page.goto('/artykuly/publikacja-alfa')
      const search = page.getByRole('button', { name: 'Otwórz wyszukiwarkę' })
      await search.click()
      await expect(page.getByTestId('spotlight-dialog')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(search).toBeFocused()
    })

    test('alert archiwum po błędzie listy (T02)', async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 820 })
      await page.route('**/api/archive/list**', (route) => route.abort('failed'))
      await page.goto('/artykuly', { waitUntil: 'networkidle' })
      await page.getByTestId('archive-category-select').selectOption('ai')
      const alert = page.getByTestId('archive-error')
      await expect(alert).toBeVisible({ timeout: 15_000 })
      await expect(alert).toHaveAttribute('role', 'alert')
    })
  })

  test.describe('AC24-P · N03 kontrast i cele 44×44', () => {
    for (const theme of THEMES) {
      test(`pomiary kontrastu i kontrolek · ${theme}`, async ({ page }) => {
        await themeInitScript(page, theme)
        await page.setViewportSize({ width: 1200, height: 900 })
        await page.goto('/artykuly/publikacja-alfa')
        const samples = await sampleKeyContrastPairs(page)
        expect(samples.length).toBeGreaterThan(3)
        await assertContrastSamples(samples)
        await measureIconControlSizes(page)
      })
    }
  })

  test.describe('AC24-P · N07 typografia i hero', () => {
    for (const width of [320, 1024] as const) {
      test(`fonty i hasło hero przy ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/')
        await assertTypographyFonts(page)
        const heading = page.getByRole('heading', { level: 1, name: TAGLINE })
        await expect(heading).toBeVisible()
        const taglineBox = await heading.boundingBox()
        const portraitBox = await page.getByTestId('hero-portrait').boundingBox()
        expect(taglineBox).not.toBeNull()
        if (portraitBox && taglineBox) {
          const overlaps =
            taglineBox.x < portraitBox.x + portraitBox.width &&
            taglineBox.x + taglineBox.width > portraitBox.x &&
            taglineBox.y < portraitBox.y + portraitBox.height &&
            taglineBox.y + taglineBox.height > portraitBox.y
          expect(overlaps, 'Hasło hero nie nachodzi na portret').toBe(false)
        }
      })
    }
  })

  test.describe('AC24-P · N08 portret bez zmian między motywami', () => {
    for (const width of [390, 1200] as const) {
      test(`hero i biogram ${width}px`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 900 })
        await themeInitScript(page, 'light')
        for (const { path, testId } of [
          { path: '/', testId: 'hero-portrait' },
          { path: '/o-mnie', testId: 'about-portrait' },
        ]) {
          await page.goto(path)
          const img = page.getByTestId(testId)
          await expect(img).toHaveAttribute('width', '600')
          await expect(img).toHaveAttribute('height', '600')
          await comparePortraitLightDark(page, path, testId, testInfo)
        }
      })
    }
  })

  test.describe('AC24-N · próba kontrolna audytu', () => {
    test('injected kontrast i pułapka blokują odbiór', async ({ page }) => {
      await page.setContent(`
        <html lang="pl"><body>
          <p style="color:#cccccc;background:#ffffff;font-size:14px">Tekst kontrolny</p>
          <div role="dialog" aria-modal="true" tabindex="0"><button>Uwięziony</button></div>
        </body></html>
      `)
      const axe = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag22aa']).analyze()
      const axeGate = gateFromAxeViolations(axe.violations)
      expect(axeGate.ok).toBe(false)

      const contrastGate = gateFromContrastSamples([
        {
          label: 'control',
          ratio: 1.6,
          requirement: 'normal',
          foreground: 'rgb(204,204,204)',
          background: 'rgb(255,255,255)',
        },
      ])
      expect(contrastGate.ok).toBe(false)

      const trapGate = gateFromFocusTrapMarkup(await page.content())
      expect(trapGate.ok).toBe(false)

      const signOff = us24PositiveSignOff([axeGate, contrastGate, trapGate])
      expect(signOff.ok).toBe(false)
    })
  })

  test.describe('AC24-B · N05 układ Q02', () => {
    test('kolumny archiwum i szerokości kontenera', async ({ page }) => {
      test.setTimeout(240_000)
      const server = await prepareCatalogServer(8)
      try {
        const expectations: Array<{ width: number; cols: number }> = [
          { width: 320, cols: 1 },
          { width: 390, cols: 1 },
          { width: 760, cols: 1 },
          { width: 761, cols: 2 },
          { width: 1023, cols: 2 },
          { width: 1024, cols: 3 },
          { width: 1200, cols: 3 },
          { width: 1440, cols: 3 },
          { width: 3440, cols: 3 },
        ]
        for (const { width, cols } of expectations) {
          await page.setViewportSize({ width, height: 900 })
          await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
          const { maxCols, cssColumns } = await countArchiveGridColumns(page)
          expect(Number(cssColumns), `width=${width} --z-columns`).toBe(cols)
          expect(maxCols, `width=${width} rendered columns`).toBe(cols)
        }

        await page.setViewportSize({ width: 3440, height: 900 })
        await page.goto(`${server.baseURL}/artykuly/${server.slugs[0]}`)
        const widths = await measureContainerAndReadingWidths(page)
        expect(widths.headerWidth).toBeLessThanOrEqual(1216 + 2)
        expect(widths.readingWidth).toBeLessThanOrEqual(720 + 2)

        await page.setViewportSize({ width: 1024, height: 900 })
        await page.goto(`${server.baseURL}/laboratorium`)
        const labGrid = page.locator('.z-lab')
        if ((await labGrid.count()) > 0) {
          const labColCount = await labGrid.evaluate((grid) => {
            const cards = grid.querySelectorAll('[data-testid="article-card"]')
            const xs = new Set<number>()
            cards.forEach((card) => xs.add(Math.round(card.getBoundingClientRect().x)))
            return xs.size
          })
          expect(labColCount).toBeLessThanOrEqual(2)
        }
      } finally {
        await server.cleanup()
      }
    })

    test('brak poziomego przewijania przy 320px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto('/artykuly/publikacja-alfa')
      await assertNoHorizontalOverflow(page)
    })
  })

  test.describe('AC24-B · N04 powiększenie, odstępy i ruch', () => {
    test('tekst 200% i odstępy 1.4.12 bez poziomego overflow', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto('/artykuly/publikacja-alfa')
      await page.addStyleTag({
        content: `
          html { font-size: 200% !important; }
          * {
            line-height: 1.5 !important;
            letter-spacing: 0.12em !important;
            word-spacing: 0.16em !important;
          }
          p { margin-bottom: 2em !important; }
        `,
      })
      const mainOverflow = await page.evaluate(() => {
        const main = document.querySelector('main')
        return {
          scrollWidth: main?.scrollWidth ?? 0,
          clientWidth: main?.clientWidth ?? 0,
        }
      })
      expect(mainOverflow.scrollWidth).toBeLessThanOrEqual(mainOverflow.clientWidth + 2)
      await expect(page.locator('main')).toBeVisible()
    })

    test('prefers-reduced-motion: menu i Spotlight działają', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 820 })
      await page.goto('/artykuly')
      await page.getByRole('button', { name: 'Otwórz menu' }).click()
      await expect(page.getByRole('navigation', { name: 'Menu główne' })).toBeVisible()
      await page.keyboard.press('Escape')

      await page.setViewportSize({ width: 1200, height: 820 })
      const search = page.getByRole('button', { name: 'Otwórz wyszukiwarkę' })
      await search.click()
      await expect(page.getByTestId('spotlight-input')).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(search).toBeFocused()
    })
  })

  test.describe('AC24-B · N06 obrót i stan', () => {
    test('filtry, motyw i przewijanie po zwężeniu', async ({ page }) => {
      await themeInitScript(page, 'dark')
      await page.setViewportSize({ width: 390, height: 700 })
      await page.goto('/artykuly?kategoria=ai&format=essay')
      await page.evaluate(() => window.scrollTo(0, 280))
      const scrollBefore = await page.evaluate(() => window.scrollY)
      expect(scrollBefore).toBeGreaterThan(0)

      await page.setViewportSize({ width: 760, height: 500 })
      expect(page.url()).toContain('kategoria=ai')
      expect(page.url()).toContain('format=essay')
      await expect.poll(() => readPageTheme(page)).toBe('dark')
      const scrollAfter = await page.evaluate(() => window.scrollY)
      expect(scrollAfter).toBeGreaterThan(0)

      await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Otwórz wyszukiwarkę' })).toBeFocused()
    })
  })

  test('macierz szerokości granicznych — brak overflow', async ({ page }) => {
    for (const width of US24_BOUNDARY_WIDTHS) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await assertNoHorizontalOverflow(page)
    }
  })
})
