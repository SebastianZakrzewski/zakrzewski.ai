export type ColdLoadMetrics = {
  lcpMs: number | null
  cls: number
  transferKiB: number
  breakdownKiB: Record<string, number>
}

export type LayoutShiftSample = {
  value: number
  hadRecentInput?: boolean
  startTime: number
}

/** Maksymalna suma w jednym oknie sesji (luka 1 s, limit 5 s) — jak CLS laboratoryjne. */
export function computeClsSessionWindowMax(entries: readonly LayoutShiftSample[]): number {
  const relevant = entries.filter((entry) => !entry.hadRecentInput)
  if (relevant.length === 0) return 0

  const sorted = [...relevant].sort((a, b) => a.startTime - b.startTime)
  let maxSessionScore = 0
  let sessionScore = 0
  let sessionStart = sorted[0]!.startTime
  let lastShiftTime = sorted[0]!.startTime

  for (const entry of sorted) {
    const gapMs = entry.startTime - lastShiftTime
    const sessionAgeMs = entry.startTime - sessionStart
    if (gapMs > 1000 || sessionAgeMs > 5000) {
      maxSessionScore = Math.max(maxSessionScore, sessionScore)
      sessionScore = 0
      sessionStart = entry.startTime
    }
    sessionScore += entry.value
    lastShiftTime = entry.startTime
  }
  return Math.max(maxSessionScore, sessionScore)
}

export function installUs25WebVitalsObservers(): void {
  const win = window as unknown as {
    __us25LcpMs?: number
    __us25LayoutShifts?: LayoutShiftSample[]
  }
  win.__us25LayoutShifts = []

  new PerformanceObserver((list) => {
    const entries = list.getEntries()
    const last = entries[entries.length - 1] as PerformanceEntry & {
      renderTime?: number
      loadTime?: number
    }
    if (last) {
      win.__us25LcpMs = last.renderTime ?? last.loadTime ?? last.startTime
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true })

  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const shift = entry as PerformanceEntry & {
        value: number
        hadRecentInput?: boolean
      }
      win.__us25LayoutShifts!.push({
        value: shift.value,
        hadRecentInput: shift.hadRecentInput,
        startTime: shift.startTime,
      })
    }
  }).observe({ type: 'layout-shift', buffered: true })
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
  const win = window as unknown as {
    __us25LcpMs?: number
    __us25LayoutShifts?: LayoutShiftSample[]
  }
  let lcpMs: number | null = win.__us25LcpMs ?? null
  if (lcpMs === null) {
    const lcpEntries = performance.getEntriesByType('largest-contentful-paint')
    if (lcpEntries.length > 0) {
      const last = lcpEntries[lcpEntries.length - 1] as PerformanceEntry & {
        renderTime?: number
        loadTime?: number
      }
      lcpMs = last.renderTime ?? last.loadTime ?? last.startTime
    }
  }

  const observedShifts = win.__us25LayoutShifts ?? []
  const fallbackShifts = performance.getEntriesByType('layout-shift').map((entry) => {
    const shift = entry as PerformanceEntry & { value: number; hadRecentInput?: boolean }
    return {
      value: shift.value,
      hadRecentInput: shift.hadRecentInput,
      startTime: shift.startTime,
    }
  })
  const layoutShifts = observedShifts.length > 0 ? observedShifts : fallbackShifts
  const relevant = layoutShifts.filter((entry) => !entry.hadRecentInput)
  let cls = 0
  if (relevant.length > 0) {
    const sorted = [...relevant].sort((a, b) => a.startTime - b.startTime)
    let maxSessionScore = 0
    let sessionScore = 0
    let sessionStart = sorted[0]!.startTime
    let lastShiftTime = sorted[0]!.startTime
    for (const entry of sorted) {
      const gapMs = entry.startTime - lastShiftTime
      const sessionAgeMs = entry.startTime - sessionStart
      if (gapMs > 1000 || sessionAgeMs > 5000) {
        maxSessionScore = Math.max(maxSessionScore, sessionScore)
        sessionScore = 0
        sessionStart = entry.startTime
      }
      sessionScore += entry.value
      lastShiftTime = entry.startTime
    }
    cls = Math.max(maxSessionScore, sessionScore)
  }

  return {
    lcpMs,
    cls,
    transferKiB: toKiB(transferBytes),
    breakdownKiB: breakdown,
  }
}
