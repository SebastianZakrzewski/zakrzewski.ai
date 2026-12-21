import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import {
  gateFromAxeViolations,
  type AuditGateResult,
} from '../../src/features/accessibility/audit-gate.ts'
import {
  contrastRatio,
  isLargeText,
  parseRgb,
  type ContrastSample,
} from '../../src/features/accessibility/contrast.ts'
import {
  gateFromFocusTrapProbe,
  type FocusTrapProbeResult,
} from '../../src/features/accessibility/focus-trap-audit.ts'

export const US24_PUBLIC_ROUTES = [
  '/',
  '/artykuly',
  '/artykuly/publikacja-alfa',
  '/laboratorium',
  '/o-mnie',
  '/polityka-prywatnosci',
  '/nie-istnieje-404',
] as const

export const US24_AXE_ROUTES = [
  '/',
  '/artykuly',
  '/artykuly/publikacja-alfa',
  '/laboratorium',
  '/o-mnie',
  '/polityka-prywatnosci',
  '/nie-istnieje-404',
] as const

export const US24_BOUNDARY_WIDTHS = [320, 390, 760, 761, 1023, 1024, 1200, 1440, 3440] as const

export const WCAG_AXE_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22a',
  'wcag22aa',
] as const

export const WCAG_1412_STYLES = `
  html { font-size: 200% !important; }
  * {
    line-height: 1.5 !important;
    letter-spacing: 0.12em !important;
    word-spacing: 0.16em !important;
  }
  p { margin-bottom: 2em !important; }
`

export type ThemeMode = 'light' | 'dark'

export async function readPageTheme(page: Page): Promise<ThemeMode> {
  return page.evaluate(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))
}

export async function themeInitScript(page: Page, theme: ThemeMode) {
  await page.addInitScript((mode) => {
    localStorage.setItem('zakrzewski-theme', mode)
  }, theme)
}

export async function runWcagAxeAudit(page: Page): Promise<AuditGateResult> {
  const results = await new AxeBuilder({ page }).withTags([...WCAG_AXE_TAGS]).analyze()
  return gateFromAxeViolations(results.violations)
}

export function formatAxeFailures(gate: AuditGateResult): string {
  return gate.violations.map((v) => `${v.id}: ${v.detail}`).join('\n')
}

type ContrastProbe = {
  label: string
  selector: string
  requirement: ContrastSample['requirement']
}

const CONTRAST_PROBES: ContrastProbe[] = [
  { label: 'main-body', selector: 'main#tresc', requirement: 'normal' },
  { label: 'heading-h1', selector: 'main h1', requirement: 'large' },
  {
    label: 'muted-reading-meta',
    selector: '[data-testid="article-reading-minutes"]',
    requirement: 'normal',
  },
  { label: 'archive-status', selector: '[data-testid="archive-status"]', requirement: 'normal' },
  { label: 'main-link', selector: 'main a[href]', requirement: 'normal' },
  {
    label: 'archive-select-border',
    selector: '[data-testid="archive-category-select"]',
    requirement: 'ui',
  },
  { label: 'focus-button', selector: 'header button', requirement: 'ui' },
]

const N03_CONTRAST_ROUTES = [
  '/',
  '/artykuly',
  '/artykuly/publikacja-alfa',
  '/laboratorium',
  '/o-mnie',
] as const

export async function sampleContrastPairsOnPage(page: Page): Promise<ContrastSample[]> {
  return page.evaluate((probes) => {
    function parseRgbLocal(css: string) {
      const parts = css.match(/\d+(?:\.\d+)?/g)
      if (!parts || parts.length < 3) return null
      return { r: +parts[0], g: +parts[1], b: +parts[2] }
    }

    function relativeLuminance(r: number, g: number, b: number) {
      const lin = (c: number) => {
        const v = c / 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    }

    function ratio(
      fg: { r: number; g: number; b: number },
      bg: { r: number; g: number; b: number },
    ) {
      const l1 = relativeLuminance(fg.r, fg.g, fg.b)
      const l2 = relativeLuminance(bg.r, bg.g, bg.b)
      const lighter = Math.max(l1, l2)
      const darker = Math.min(l1, l2)
      return (lighter + 0.05) / (darker + 0.05)
    }

    function effectiveBg(el: Element): string {
      let node: Element | null = el
      while (node) {
        const bg = getComputedStyle(node).backgroundColor
        if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg
        node = node.parentElement
      }
      return getComputedStyle(document.body).backgroundColor
    }

    function uiContrast(el: Element) {
      const style = getComputedStyle(el)
      const border = style.borderColor
      const bg = effectiveBg(el)
      const fg = parseRgbLocal(border)
      const background = parseRgbLocal(bg)
      if (!fg || !background) return null
      return {
        ratio: ratio(fg, background),
        foreground: border,
        background: bg,
      }
    }

    const samples: ContrastSample[] = []
    for (const probe of probes) {
      const el = document.querySelector(probe.selector)
      if (!el) continue
      if (probe.requirement === 'ui') {
        const ui = uiContrast(el)
        if (!ui) continue
        samples.push({
          label: probe.label,
          ratio: ui.ratio,
          requirement: 'ui',
          foreground: ui.foreground,
          background: ui.background,
        })
        continue
      }
      const style = getComputedStyle(el)
      const fg = parseRgbLocal(style.color)
      const bg = parseRgbLocal(effectiveBg(el))
      if (!fg || !bg) continue
      const fontSize = parseFloat(style.fontSize) || 16
      const fontWeight = parseInt(style.fontWeight, 10) || 400
      const requirement =
        probe.requirement === 'large' || fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700)
          ? 'large'
          : probe.requirement
      samples.push({
        label: probe.label,
        ratio: ratio(fg, bg),
        requirement,
        foreground: style.color,
        background: effectiveBg(el),
      })
    }
    return samples
  }, CONTRAST_PROBES)
}

export async function sampleKeyContrastPairs(page: Page): Promise<ContrastSample[]> {
  const collected: ContrastSample[] = []
  for (const route of N03_CONTRAST_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    const onPage = await sampleContrastPairsOnPage(page)
    for (const sample of onPage) {
      collected.push({ ...sample, label: `${route} · ${sample.label}` })
    }
  }
  return collected
}

export async function measureContrastForSelector(
  page: Page,
  selector: string,
  label: string,
): Promise<ContrastSample | null> {
  const samples = await page.evaluate(
    ({ sel, sampleLabel }) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const style = getComputedStyle(el)
      const parts = style.color.match(/\d+(?:\.\d+)?/g)
      if (!parts || parts.length < 3) return null
      const fg = { r: +parts[0], g: +parts[1], b: +parts[2] }
      let node: Element | null = el
      let bgCss = getComputedStyle(document.body).backgroundColor
      while (node) {
        const bg = getComputedStyle(node).backgroundColor
        if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
          bgCss = bg
          break
        }
        node = node.parentElement
      }
      const bgParts = bgCss.match(/\d+(?:\.\d+)?/g)
      if (!bgParts || bgParts.length < 3) return null
      const bg = { r: +bgParts[0], g: +bgParts[1], b: +bgParts[2] }
      const lin = (c: number) => {
        const v = c / 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      const l1 = 0.2126 * lin(fg.r) + 0.7152 * lin(fg.g) + 0.0722 * lin(fg.b)
      const l2 = 0.2126 * lin(bg.r) + 0.7152 * lin(bg.g) + 0.0722 * lin(bg.b)
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      return {
        label: sampleLabel,
        ratio,
        requirement: 'normal' as const,
        foreground: style.color,
        background: bgCss,
      }
    },
    { sel: selector, sampleLabel: label },
  )
  return samples
}

export async function assertContrastSamples(samples: ContrastSample[]) {
  expect(samples.length, 'Brak próbek kontrastu').toBeGreaterThan(0)
  for (const sample of samples) {
    const fg = parseRgb(sample.foreground)
    const bg = parseRgb(sample.background)
    expect(fg, `Nieparsowalny kolor tekstu: ${sample.label}`).not.toBeNull()
    expect(bg, `Nieparsowalny kolor tła: ${sample.label}`).not.toBeNull()
    const recomputed = contrastRatio(fg!, bg!)
    expect(recomputed).toBeCloseTo(sample.ratio, 1)
    const min = sample.requirement === 'large' || sample.requirement === 'ui' ? 3 : 4.5
    expect(sample.ratio, `${sample.label} ${sample.ratio}:1`).toBeGreaterThanOrEqual(min)
  }
}

export async function measureIconControlSizes(page: Page, viewport: 'mobile' | 'desktop') {
  const candidates =
    viewport === 'mobile'
      ? ['Otwórz menu', 'Otwórz wyszukiwarkę', 'Włącz tryb ciemny', 'Włącz tryb jasny']
      : ['Otwórz wyszukiwarkę', 'Włącz tryb ciemny', 'Włącz tryb jasny']
  const sizes: Array<{ name: string; width: number; height: number }> = []
  for (const name of candidates) {
    const locator = page.getByRole('button', { name })
    if ((await locator.count()) === 0) continue
    const button = locator.first()
    if (!(await button.isVisible())) continue
    const box = await button.boundingBox()
    expect(box, name).not.toBeNull()
    sizes.push({ name, width: box!.width, height: box!.height })
    expect(box!.width, name).toBeGreaterThanOrEqual(44)
    expect(box!.height, name).toBeGreaterThanOrEqual(44)
  }
  const minimum = viewport === 'mobile' ? 3 : 2
  expect(sizes.length, `Za mało kontrolek ≥44px przy ${viewport}`).toBeGreaterThanOrEqual(minimum)
  return sizes
}

export async function assertLandmarks(page: Page) {
  await expect(page.locator('header').first()).toBeVisible()
  await expect(page.locator('main#tresc')).toBeVisible()
  await expect(page.locator('footer').first()).toBeVisible()
  await expect(page.getByRole('navigation').first()).toBeVisible()
}

export async function assertFocusVisibleOutline(page: Page) {
  const link = page.getByRole('link', { name: 'Przejdź do treści' })
  await link.focus()
  const outlineWidth = await link.evaluate((el) => getComputedStyle(el).outlineWidth)
  expect(outlineWidth).not.toBe('0px')
}

export async function countArchiveGridColumns(page: Page) {
  const grid = page.getByTestId('article-card-list')
  await expect(grid).toBeVisible()
  const boxes = await grid.getByTestId('article-card').evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect()
      return { x: Math.round(rect.x), y: Math.round(rect.y) }
    }),
  )
  const rows = new Map<number, number>()
  for (const box of boxes) {
    rows.set(box.y, (rows.get(box.y) ?? 0) + 1)
  }
  const columnCounts = [...rows.values()]
  const maxCols = columnCounts.length > 0 ? Math.max(...columnCounts) : 0
  const cssColumns = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--z-columns').trim(),
  )
  return { maxCols, cssColumns, rows: columnCounts }
}

export async function countLabGridColumns(page: Page) {
  const labGrid = page.locator('.z-lab')
  await expect(labGrid, 'Brak siatki .z-lab na Laboratorium').toHaveCount(1)
  return labGrid.evaluate((grid) => {
    const cards = grid.querySelectorAll('[data-testid="article-card"]')
    const xs = new Set<number>()
    cards.forEach((card) => xs.add(Math.round(card.getBoundingClientRect().x)))
    return xs.size
  })
}

export async function assertDocumentNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => {
    const inner = window.innerWidth
    const doc = document.documentElement.scrollWidth
    const bar = document.querySelector('[data-testid="site-header-bar"]')
    const selects = [
      ...document.querySelectorAll(
        '[data-testid="archive-category-select"], [data-testid="archive-format-select"]',
      ),
    ]
    const boxes = selects.map((el) => {
      const rect = el.getBoundingClientRect()
      return { right: rect.right, id: (el as HTMLElement).dataset.testid ?? 'select' }
    })
    const barRight = bar ? bar.getBoundingClientRect().right : 0
    return { inner, doc, barRight, boxes }
  })
  expect(
    metrics.doc,
    `document scrollWidth=${metrics.doc} > innerWidth=${metrics.inner}`,
  ).toBeLessThanOrEqual(metrics.inner + 1)
  if (metrics.barRight > 0) {
    expect(metrics.barRight).toBeLessThanOrEqual(metrics.inner + 1)
  }
  for (const box of metrics.boxes) {
    expect(box.right, `${box.id} wychodzi poza viewport`).toBeLessThanOrEqual(metrics.inner + 1)
  }
}

export async function assertLayoutWidths(
  page: Page,
  options?: { expectNearMaxContainer?: boolean },
) {
  const widths = await page.evaluate(() => {
    const bar = document.querySelector('[data-testid="site-header-bar"]')
    const main = document.querySelector('main#tresc')
    const readingHeader = document.querySelector('[data-testid="article-reading-header"]')
    const readingBody = document.querySelector('[data-testid="article-reading-body"]')
    if (!bar) return { kind: 'missing' as const, field: 'site-header-bar' }
    if (!main) return { kind: 'missing' as const, field: 'main#tresc' }
    const headerBarWidth = bar.getBoundingClientRect().width
    const mainWidth = main.getBoundingClientRect().width
    let readingWidth = 0
    if (readingHeader) readingWidth = readingHeader.getBoundingClientRect().width
    else if (readingBody) readingWidth = readingBody.getBoundingClientRect().width
    return {
      kind: 'ok' as const,
      headerBarWidth,
      mainWidth,
      readingWidth,
      hasArticle: Boolean(readingHeader || readingBody),
    }
  })

  if (widths.kind === 'missing') {
    throw new Error(`Brak elementu do pomiaru szerokości: ${widths.field}`)
  }

  expect(widths.headerBarWidth).toBeGreaterThan(0)
  expect(widths.headerBarWidth).toBeLessThanOrEqual(1216 + 1)
  expect(widths.mainWidth).toBeGreaterThan(0)
  expect(widths.mainWidth).toBeLessThanOrEqual(1216 + 1)

  if (options?.expectNearMaxContainer) {
    expect(widths.headerBarWidth).toBeGreaterThan(1100)
    expect(widths.mainWidth).toBeGreaterThan(1100)
  }

  if (widths.hasArticle) {
    expect(widths.readingWidth).toBeGreaterThan(0)
    expect(widths.readingWidth).toBeLessThanOrEqual(720 + 1)
  }
}

/** @deprecated użyj assertDocumentNoHorizontalOverflow */
export async function assertNoHorizontalOverflow(page: Page) {
  await assertDocumentNoHorizontalOverflow(page)
}

export async function assertTypographyFonts(page: Page) {
  const fonts = await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    const body = document.body
    const prose = document.querySelector('[data-testid="article-reading-body"]')
    return {
      heading: h1 ? getComputedStyle(h1).fontFamily.toLowerCase() : '',
      body: getComputedStyle(body).fontFamily.toLowerCase(),
      prose: prose ? getComputedStyle(prose).fontFamily.toLowerCase() : null,
    }
  })
  expect(fonts.heading).toContain('playfair')
  expect(fonts.body).toContain('inter')
  if (fonts.prose) {
    expect(fonts.prose).toContain('lora')
  }
}

/** Naciska Tab startując z elementu w pułapce; trapped=true gdy fokus nie trafi w element po pułapce. */
export async function probeTabTrapBlocksExit(
  page: Page,
  options: {
    trapFocusSelector: string
    outsideAfterSelector: string
    tabPresses?: number
  },
): Promise<FocusTrapProbeResult> {
  await page.locator(options.trapFocusSelector).focus()
  const outsideId = await page.locator(options.outsideAfterSelector).evaluate((el) => el.id)
  const visitedFocusIds: string[] = []
  let reachedOutside = false
  const presses = options.tabPresses ?? 20
  for (let step = 0; step < presses; step += 1) {
    await page.keyboard.press('Tab')
    const activeId = await page.evaluate(() => document.activeElement?.id ?? '(brak-id)')
    visitedFocusIds.push(activeId)
    if (activeId === outsideId) reachedOutside = true
  }
  return {
    trapped: !reachedOutside,
    visitedFocusIds,
  }
}

export function assertFocusTrapProbe(result: FocusTrapProbeResult, expectTrapped: boolean) {
  const gate = gateFromFocusTrapProbe(result)
  expect(gate.ok).toBe(!expectTrapped)
}

export function isLargeTextFromCss(fontSizePx: number, fontWeight: number): boolean {
  return isLargeText(fontSizePx, fontWeight)
}
