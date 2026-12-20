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

export const US24_PUBLIC_ROUTES = [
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

export type ThemeMode = 'light' | 'dark'

export async function readPageTheme(page: Page): Promise<ThemeMode> {
  return page.evaluate(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))
}

export async function setTheme(page: Page, theme: ThemeMode) {
  await page.evaluate((mode) => {
    try {
      localStorage.setItem('zakrzewski-theme', mode)
    } catch {
      // ignore blocked storage in edge cases
    }
    if (mode === 'dark') document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }, theme)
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

export async function sampleKeyContrastPairs(page: Page): Promise<ContrastSample[]> {
  return page.evaluate(() => {
    function parseRgbLocal(css: string) {
      const m = /^rgba?\(\s*(\d+)[^)]+\)/.exec(css.trim())
      if (!m) return null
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

    function largeText(fs: number, fw: number) {
      if (fs >= 24) return true
      return fs >= 18.66 && fw >= 700
    }

    const selectors: Array<{ label: string; sel: string }> = [
      { label: 'main-body', sel: 'main' },
      { label: 'heading-h1', sel: 'main h1' },
      { label: 'muted', sel: 'main .z-muted, main [class*="muted"]' },
      { label: 'link', sel: 'main a[href]' },
      { label: 'button', sel: 'header button, main button' },
    ]

    const samples: Array<{
      label: string
      ratio: number
      requirement: 'normal' | 'large' | 'ui'
      foreground: string
      background: string
    }> = []

    for (const { label, sel } of selectors) {
      const el = document.querySelector(sel)
      if (!el) continue
      const style = getComputedStyle(el)
      const fg = parseRgbLocal(style.color)
      const bg = parseRgbLocal(effectiveBg(el))
      if (!fg || !bg) continue
      const fontSize = parseFloat(style.fontSize) || 16
      const fontWeight = parseInt(style.fontWeight, 10) || 400
      samples.push({
        label,
        ratio: ratio(fg, bg),
        requirement: largeText(fontSize, fontWeight) ? 'large' : 'normal',
        foreground: style.color,
        background: effectiveBg(el),
      })
    }
    return samples
  })
}

export async function assertContrastSamples(samples: ContrastSample[]) {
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

export async function measureIconControlSizes(page: Page) {
  const names = [
    'Włącz tryb ciemny',
    'Włącz tryb jasny',
    'Otwórz menu',
    'Otwórz wyszukiwarkę',
    'Zamknij menu',
  ]
  const sizes: Array<{ name: string; width: number; height: number }> = []
  for (const name of names) {
    const button = page.getByRole('button', { name })
    if ((await button.count()) === 0) continue
    const box = await button.first().boundingBox()
    expect(box).not.toBeNull()
    sizes.push({ name, width: box!.width, height: box!.height })
    expect(box!.width, name).toBeGreaterThanOrEqual(44)
    expect(box!.height, name).toBeGreaterThanOrEqual(44)
  }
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
  const outlineWidth = await link.evaluate((el) => {
    const style = getComputedStyle(el)
    return style.outlineWidth
  })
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

export async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1)
}

export async function measureContainerAndReadingWidths(page: Page) {
  return page.evaluate(() => {
    const headerInner = document.querySelector('header')?.firstElementChild as HTMLElement | null
    const readingCol = document.querySelector(
      '[data-testid="article-reading"] .header',
    ) as HTMLElement | null
    const mainEl = document.querySelector('main') as HTMLElement | null
    return {
      headerWidth: headerInner ? headerInner.getBoundingClientRect().width : 0,
      mainWidth: mainEl ? mainEl.getBoundingClientRect().width : 0,
      readingWidth: readingCol ? readingCol.getBoundingClientRect().width : 0,
    }
  })
}

export async function assertTypographyFonts(page: Page) {
  const fonts = await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    const body = document.body
    return {
      heading: h1 ? getComputedStyle(h1).fontFamily.toLowerCase() : '',
      body: getComputedStyle(body).fontFamily.toLowerCase(),
    }
  })
  expect(fonts.heading).toContain('playfair')
  expect(fonts.body).toContain('lora')
}

export function isLargeTextFromCss(fontSizePx: number, fontWeight: number): boolean {
  return isLargeText(fontSizePx, fontWeight)
}
