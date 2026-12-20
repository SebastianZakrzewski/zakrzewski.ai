export const SEARCH_INDEX_PATH_PATTERN = /\/search\/index\.[a-f0-9]+\.json(?:\?|$)/i

export function isSearchIndexRequestUrl(url: string): boolean {
  try {
    const path = new URL(url).pathname
    return SEARCH_INDEX_PATH_PATTERN.test(path)
  } catch {
    return SEARCH_INDEX_PATH_PATTERN.test(url)
  }
}

export type N10IndexProbeResult =
  | { ok: true; indexBytesBeforeOpen: 0; indexRequestCountBeforeOpen: 0 }
  | {
      ok: false
      indexBytesBeforeOpen: number
      indexRequestCountBeforeOpen: number
      urls: string[]
    }

export function evaluateN10BeforeSpotlight(
  requests: readonly { url: string; transferSize?: number }[],
): N10IndexProbeResult {
  const indexHits = requests.filter((request) => isSearchIndexRequestUrl(request.url))
  const bytes = indexHits.reduce((sum, hit) => sum + (hit.transferSize ?? 0), 0)
  if (indexHits.length === 0 && bytes === 0) {
    return { ok: true, indexBytesBeforeOpen: 0, indexRequestCountBeforeOpen: 0 }
  }
  return {
    ok: false,
    indexBytesBeforeOpen: bytes,
    indexRequestCountBeforeOpen: indexHits.length,
    urls: indexHits.map((hit) => hit.url),
  }
}

export function evaluateSpotlightIndexBudgetKiB(indexBytes: number): {
  ok: boolean
  actualKiB: number
  limitKiB: number
} {
  const limitKiB = 150
  const actualKiB = indexBytes / 1024
  return { ok: actualKiB <= limitKiB, actualKiB, limitKiB }
}
