export const US25_PERF_ROUTES = ['/', '/artykuly', '/laboratorium'] as const

export type Us25PerfProfile = {
  id: 'mobile' | 'desktop'
  width: number
  height: number
  cpuThrottleRate: number
}

export const US25_PERF_PROFILES: readonly Us25PerfProfile[] = [
  { id: 'mobile', width: 390, height: 844, cpuThrottleRate: 4 },
  { id: 'desktop', width: 1200, height: 900, cpuThrottleRate: 1 },
] as const

export const US25_COLD_RUNS_PER_CELL = 3

export function us25ArticlePath(articleSlug: string): string {
  return `/artykuly/${articleSlug}`
}

export function us25AllRoutes(articleSlug: string): string[] {
  return [...US25_PERF_ROUTES.slice(0, 2), us25ArticlePath(articleSlug), US25_PERF_ROUTES[2]!]
}
