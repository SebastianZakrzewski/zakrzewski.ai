/** Względna luminancja sRGB (WCAG 2.2). */
export function relativeLuminance(r: number, g: number, b: number): number {
  const linearize = (channel: number) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

export function contrastRatio(foreground: Rgb, background: Rgb): number {
  const l1 = relativeLuminance(foreground.r, foreground.g, foreground.b)
  const l2 = relativeLuminance(background.r, background.g, background.b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export type Rgb = { r: number; g: number; b: number }

const RGBA_RE =
  /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*[\d.]+)?\s*\)$/

/** Parsuje `rgb()` / `rgba()` z getComputedStyle (bez przestrzeni kolorów). */
export function parseRgb(cssColor: string): Rgb | null {
  const trimmed = cssColor.trim()
  if (!trimmed || trimmed === 'transparent') return null
  const match = RGBA_RE.exec(trimmed)
  if (!match) return null
  return {
    r: Math.min(255, Math.round(Number(match[1]))),
    g: Math.min(255, Math.round(Number(match[2]))),
    b: Math.min(255, Math.round(Number(match[3]))),
  }
}

export type ContrastRequirement = 'normal' | 'large' | 'ui'

const MIN_RATIO: Record<ContrastRequirement, number> = {
  normal: 4.5,
  large: 3,
  ui: 3,
}

export type ContrastSample = {
  label: string
  ratio: number
  requirement: ContrastRequirement
  foreground: string
  background: string
}

export function evaluateContrastSample(
  sample: ContrastSample,
): { ok: true } | { ok: false; minRequired: number } {
  const minRequired = MIN_RATIO[sample.requirement]
  if (sample.ratio + 1e-6 < minRequired) {
    return { ok: false, minRequired }
  }
  return { ok: true }
}

export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  if (fontSizePx >= 24) return true
  return fontSizePx >= 18.66 && fontWeight >= 700
}
