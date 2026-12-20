export type ColdLoadMetrics = {
  lcpMs: number | null
  cls: number
  transferKiB: number
  breakdownKiB: Record<string, number>
}

export function collectColdLoadMetricsInPage(): ColdLoadMetrics {
  const toKiB = (bytes: number) => bytes / 1024
  const resources = performance.getEntriesByType('resource')
  const breakdown: Record<string, number> = {
    javascript: 0,
    css: 0,
    fonts: 0,
    heroImage: 0,
    document: 0,
    other: 0,
  }
  const classify = (url: string): keyof typeof breakdown => {
    let path = url
    try {
      path = new URL(url).pathname.toLowerCase()
    } catch {
      path = String(url).toLowerCase()
    }
    if (path.endsWith('.js') || path.includes('/_next/static/chunks/')) return 'javascript'
    if (path.endsWith('.css') || path.includes('/_next/static/css/')) return 'css'
    if (
      path.includes('/_next/static/media/') ||
      path.endsWith('.woff2') ||
      path.endsWith('.woff')
    ) {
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
    if (path.endsWith('.html') || path === '/' || !path.includes('.')) return 'document'
    return 'other'
  }
  let transferBytes = 0
  for (const entry of resources) {
    const resource = entry as PerformanceResourceTiming
    const size = resource.transferSize || resource.encodedBodySize || 0
    if (size <= 0) continue
    transferBytes += size
    breakdown[classify(resource.name)] += toKiB(size)
  }
  const nav = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined
  if (nav?.transferSize) {
    transferBytes += nav.transferSize
    breakdown.document += toKiB(nav.transferSize)
  }
  let lcpMs: number | null = null
  const lcpEntries = performance.getEntriesByType('largest-contentful-paint')
  if (lcpEntries.length > 0) {
    const last = lcpEntries[lcpEntries.length - 1] as PerformanceEntry & {
      renderTime?: number
      loadTime?: number
    }
    lcpMs = last.renderTime ?? last.loadTime ?? last.startTime
  }
  let cls = 0
  for (const entry of performance.getEntriesByType('layout-shift')) {
    const shift = entry as PerformanceEntry & { value: number; hadRecentInput?: boolean }
    if (!shift.hadRecentInput) cls += shift.value
  }
  return {
    lcpMs,
    cls,
    transferKiB: toKiB(transferBytes),
    breakdownKiB: breakdown,
  }
}
