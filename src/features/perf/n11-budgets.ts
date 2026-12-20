/** Robocze limity transferu po kompresji (N11) — KiB */
export const N11_WORKING_BUDGETS_KIB = {
  javascript: 200,
  css: 50,
  fonts: 150,
  heroImageMobile: 250,
  heroImageDesktop: 450,
  spotlightIndexFirstOpen: 150,
} as const

export type TransferBucket = 'javascript' | 'css' | 'fonts' | 'heroImage' | 'document' | 'other'

export type TransferBreakdownKiB = Record<TransferBucket, number>

export function emptyTransferBreakdown(): TransferBreakdownKiB {
  return {
    javascript: 0,
    css: 0,
    fonts: 0,
    heroImage: 0,
    document: 0,
    other: 0,
  }
}

function bytesToKiB(bytes: number): number {
  return bytes / 1024
}

export function classifyResourceUrl(url: string): TransferBucket {
  const path = (() => {
    try {
      return new URL(url).pathname.toLowerCase()
    } catch {
      return url.toLowerCase()
    }
  })()

  if (path.endsWith('.js') || path.includes('/_next/static/chunks/')) {
    return 'javascript'
  }
  if (path.endsWith('.css') || path.includes('/_next/static/css/')) {
    return 'css'
  }
  if (path.includes('/_next/static/media/') || path.endsWith('.woff2') || path.endsWith('.woff')) {
    return 'fonts'
  }
  if (
    path.includes('/posts/') ||
    path.endsWith('.webp') ||
    path.endsWith('.jpg') ||
    path.endsWith('.jpeg') ||
    path.endsWith('.png') ||
    path.endsWith('.svg')
  ) {
    return 'heroImage'
  }
  if (path.endsWith('.html') || path === '/' || !path.includes('.')) {
    return 'document'
  }
  return 'other'
}

export type ResourceTimingLike = {
  name: string
  transferSize?: number
  encodedBodySize?: number
}

export function breakdownFromResourceTimings(
  entries: readonly ResourceTimingLike[],
): TransferBreakdownKiB {
  const breakdown = emptyTransferBreakdown()
  for (const entry of entries) {
    const bytes = entry.transferSize ?? entry.encodedBodySize ?? 0
    if (bytes <= 0) continue
    const bucket = classifyResourceUrl(entry.name)
    breakdown[bucket] += bytesToKiB(bytes)
  }
  return breakdown
}

export function totalTransferKiB(breakdown: TransferBreakdownKiB): number {
  return Object.values(breakdown).reduce((sum, value) => sum + value, 0)
}

export type BudgetViolation = {
  bucket: keyof typeof N11_WORKING_BUDGETS_KIB | 'totalEntry'
  limitKiB: number
  actualKiB: number
  hint: string
}

export function evaluateEntryTransferBudget(
  breakdown: TransferBreakdownKiB,
  profile: 'mobile' | 'desktop',
): BudgetViolation[] {
  const violations: BudgetViolation[] = []
  const js = breakdown.javascript
  if (js > N11_WORKING_BUDGETS_KIB.javascript) {
    violations.push({
      bucket: 'javascript',
      limitKiB: N11_WORKING_BUDGETS_KIB.javascript,
      actualKiB: js,
      hint: 'Skrypty wejściowe i chunki /_next/static',
    })
  }
  if (breakdown.css > N11_WORKING_BUDGETS_KIB.css) {
    violations.push({
      bucket: 'css',
      limitKiB: N11_WORKING_BUDGETS_KIB.css,
      actualKiB: breakdown.css,
      hint: 'Arkusze /_next/static/css',
    })
  }
  if (breakdown.fonts > N11_WORKING_BUDGETS_KIB.fonts) {
    violations.push({
      bucket: 'fonts',
      limitKiB: N11_WORKING_BUDGETS_KIB.fonts,
      actualKiB: breakdown.fonts,
      hint: 'Fonty self-hosted / statyczne media',
    })
  }
  const heroLimit =
    profile === 'mobile'
      ? N11_WORKING_BUDGETS_KIB.heroImageMobile
      : N11_WORKING_BUDGETS_KIB.heroImageDesktop
  if (breakdown.heroImage > heroLimit) {
    violations.push({
      bucket: 'heroImageMobile',
      limitKiB: heroLimit,
      actualKiB: breakdown.heroImage,
      hint: 'Obrazy wpisów, hero i ilustracje /posts/',
    })
  }
  return violations
}
