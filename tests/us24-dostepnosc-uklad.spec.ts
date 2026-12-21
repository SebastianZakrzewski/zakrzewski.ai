import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import {
  gateFromAxeViolations,
  gateFromContrastSamples,
  us24PositiveSignOff,
} from '../src/features/accessibility/audit-gate.ts'
import { gateFromFocusTrapProbe } from '../src/features/accessibility/focus-trap-audit.ts'
import {
  prepareCatalogServerFromSpecs,
  prepareUs24LayoutCatalog,
  us24ArchivePairCatalogSpecs,
} from './helpers/catalog-isolated-server.ts'
import {
  assertContrastSamples,
  assertDocumentNoHorizontalOverflow,
  assertFocusVisibleOutline,
  assertFocusTrapProbe,
  assertLandmarks,
  assertLayoutWidths,
  assertTypographyFonts,
  countArchiveGridColumns,
  countLabGridColumns,
  formatAxeFailures,
  measureContrastForSelector,
  measureIconControlSizes,
  probeTabTrapBlocksExit,
  readPageTheme,
  runWcagAxeAudit,
  sampleKeyContrastPairs,
  themeInitScript,
  US24_BOUNDARY_WIDTHS,
  US24_PUBLIC_ROUTES,
  WCAG_1412_STYLES,
  type ThemeMode,
} from './helpers/us24-accessibility.ts'

test.use({ javaScriptEnabled: true })

const TAGLINE = 'Zrozumieć AI. Zrozumieć przyszłość.'
const THEMES: ThemeMode[] = ['light', 'dark']
/** Wewnętrzny margines porównania PNG portretu (12px promień + antyaliasing). */
const PORTRAIT_PNG_INSET = 14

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
  expect(light.src).toContain('/images/sebastian-portrait.webp')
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
      test(`kontrast wielu tras · ${theme}`, async ({ page }) => {
        await themeInitScript(page, theme)
        await page.setViewportSize({ width: 1200, height: 900 })
        await page.goto('/')
        await expect.poll(() => readPageTheme(page)).toBe(theme)
        const samples = await sampleKeyContrastPairs(page)
        expect(samples.length).toBeGreaterThan(8)
        await assertContrastSamples(samples)
      })

      test(`cele 44×44 desktop · ${theme}`, async ({ page }) => {
        await themeInitScript(page, theme)
        await page.setViewportSize({ width: 1200, height: 900 })
        await page.goto('/artykuly/publikacja-alfa')
        await measureIconControlSizes(page, 'desktop')
      })

      test(`cele 44×44 mobile menu · ${theme}`, async ({ page }) => {
        await themeInitScript(page, theme)
        await page.setViewportSize({ width: 390, height: 900 })
        await page.goto('/artykuly/publikacja-alfa')
        await measureIconControlSizes(page, 'mobile')
      })
    }
  })

  test.describe('AC24-P · N07 typografia i hero', () => {
    for (const theme of THEMES) {
      for (const width of [320, 1024] as const) {
        test(`fonty i hero · ${theme} · ${width}px`, async ({ page }) => {
          await themeInitScript(page, theme)
          await page.setViewportSize({ width, height: 900 })
          await page.goto('/')
          await expect.poll(() => readPageTheme(page)).toBe(theme)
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

        test(`długie tytuły i etykiety · ${theme} · ${width}px`, async ({ page }) => {
          await themeInitScript(page, theme)
          await page.setViewportSize({ width, height: 900 })
          await page.goto('/artykuly/publikacja-alfa')
          await assertTypographyFonts(page)
          const title = page.getByTestId('article-reading').getByRole('heading', { level: 1 })
          await expect(title).toBeVisible()
          const titleBox = await title.boundingBox()
          expect(titleBox).not.toBeNull()
          expect(titleBox!.width).toBeLessThanOrEqual(width + 1)
        })
      }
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
          <button id="before">Przed</button>
          <div id="trap">
            <button id="trap-a">W pułapce A</button>
            <button id="trap-b">W pułapce B</button>
          </div>
          <button id="after">Po pułapce</button>
          <p id="low-contrast" style="color:#cccccc;background:#ffffff;font-size:14px">Tekst kontrolny</p>
          <script>
            const trap = document.getElementById('trap');
            trap.addEventListener('keydown', (event) => {
              if (event.key !== 'Tab') return;
              event.preventDefault();
              const buttons = trap.querySelectorAll('button');
              const active = document.activeElement;
              let index = Array.prototype.indexOf.call(buttons, active);
              if (index < 0) index = 0;
              const next = event.shiftKey
                ? (index <= 0 ? buttons.length - 1 : index - 1)
                : (index + 1) % buttons.length;
              buttons[next].focus();
            });
          </script>
        </body></html>
      `)
      const axe = await new AxeBuilder({ page }).withTags(['wcag2aa', 'wcag22aa']).analyze()
      const axeGate = gateFromAxeViolations(axe.violations)
      expect(axeGate.ok).toBe(false)

      const measured = await measureContrastForSelector(
        page,
        '#low-contrast',
        'fixture-low-contrast',
      )
      expect(measured).not.toBeNull()
      expect(measured!.ratio).toBeLessThan(4.5)
      const contrastGate = gateFromContrastSamples([measured!])
      expect(contrastGate.ok).toBe(false)

      const trapProbe = await probeTabTrapBlocksExit(page, {
        trapFocusSelector: '#trap-a',
        outsideAfterSelector: '#after',
      })
      expect(trapProbe.trapped).toBe(true)
      const trapGate = gateFromFocusTrapProbe(trapProbe)
      expect(trapGate.ok).toBe(false)
      assertFocusTrapProbe(trapProbe, true)

      const signOff = us24PositiveSignOff([axeGate, contrastGate, trapGate])
      expect(signOff.ok).toBe(false)
    })
  })

  test.describe('AC24-B · N05 układ Q02', () => {
    test('kolumny archiwum, pary, laboratorium i szerokości', async ({ page }) => {
      test.setTimeout(360_000)
      const server = await prepareUs24LayoutCatalog()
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
          await assertLayoutWidths(
            page,
            width === 3440 ? { expectNearMaxContainer: true } : undefined,
          )

          await page.goto(`${server.baseURL}/laboratorium`, { waitUntil: 'networkidle' })
          const labColCount = await countLabGridColumns(page)
          expect(labColCount, `Laboratorium width=${width}`).toBeLessThanOrEqual(2)
        }

        await page.setViewportSize({ width: 3440, height: 900 })
        const articleSlug =
          server.slugs.find((slug) => slug.startsWith('us24-arch-')) ?? server.slugs[0]
        await page.goto(`${server.baseURL}/artykuly/${articleSlug}`)
        await assertLayoutWidths(page, { expectNearMaxContainer: true })
      } finally {
        await server.cleanup()
      }
    })

    test('para kart archiwum — max 2 kolumny (data-count=2)', async ({ page }) => {
      test.setTimeout(240_000)
      const server = await prepareCatalogServerFromSpecs(us24ArchivePairCatalogSpecs())
      try {
        for (const width of [761, 1024, 1200, 1440] as const) {
          await page.setViewportSize({ width, height: 900 })
          await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
          const grid = page.getByTestId('article-card-list')
          await expect(grid).toHaveAttribute('data-count', '2')
          const { maxCols } = await countArchiveGridColumns(page)
          expect(maxCols, `para przy ${width}px`).toBeLessThanOrEqual(2)
        }
      } finally {
        await server.cleanup()
      }
    })

    test('brak poziomego przewijania przy 320px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto('/artykuly/publikacja-alfa')
      await assertDocumentNoHorizontalOverflow(page)
    })
  })

  test.describe('AC24-B · N04 powiększenie, odstępy i ruch', () => {
    test('tekst 200% i odstępy 1.4.12 bez overflow dokumentu', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 })
      for (const route of ['/artykuly', '/artykuly/publikacja-alfa'] as const) {
        await page.goto(route)
        await page.addStyleTag({ content: WCAG_1412_STYLES })
        await assertDocumentNoHorizontalOverflow(page)
        await expect(page.locator('main')).toBeVisible()
      }
    })

    test('prefers-reduced-motion: menu, filtry i Spotlight', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 390, height: 820 })
      await page.goto('/artykuly')
      await page.getByRole('button', { name: 'Otwórz menu' }).click()
      await expect(page.getByRole('navigation', { name: 'Menu główne' })).toBeVisible()
      await page.keyboard.press('Escape')

      await page.getByTestId('archive-category-select').selectOption('ai')
      await expect(page.getByTestId('archive-category-select')).toHaveValue('ai')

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

    test('Spotlight: fraza i scroll artykułu przy zmianie orientacji', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/artykuly/publikacja-alfa')
      await page.evaluate(() => window.scrollTo(0, 420))
      const articleScrollPortrait = await page.evaluate(() => window.scrollY)
      expect(articleScrollPortrait).toBeGreaterThan(100)

      const search = page.getByRole('button', { name: 'Otwórz wyszukiwarkę' })
      await search.click()
      const phrase = 'publikacja'
      await page.getByTestId('spotlight-input').fill(phrase)
      await page.keyboard.press('Escape')
      await expect(search).toBeFocused()

      await page.setViewportSize({ width: 844, height: 390 })
      await search.click()
      await expect(page.getByTestId('spotlight-input')).toHaveValue(phrase)
      await page.keyboard.press('Escape')

      const scrollLandscape = await page.evaluate(() => window.scrollY)
      expect(scrollLandscape).toBeGreaterThan(50)

      await page.setViewportSize({ width: 390, height: 844 })
      const scrollBack = await page.evaluate(() => window.scrollY)
      expect(scrollBack).toBeGreaterThan(50)
    })
  })

  test('macierz szerokości granicznych — brak overflow dokumentu', async ({ page }) => {
    for (const width of US24_BOUNDARY_WIDTHS) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await assertDocumentNoHorizontalOverflow(page)
    }
  })
})
