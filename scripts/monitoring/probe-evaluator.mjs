/** @typedef {{ path: string, statusCode: number, body: string, canaryFragment: string }} PageFetchSnapshot */

/** @typedef {{
  path: string,
  ok: boolean,
  reason?: 'http' | 'canary',
  statusCode: number,
}} PageProbeResult */

/** @typedef {{
  at: string,
  executed: true,
  success: boolean,
  pages: PageProbeResult[],
}} SyntheticProbeEvaluation */

/**
 * @param {PageFetchSnapshot} page
 * @returns {PageProbeResult}
 */
export function evaluatePageProbe(page) {
  const base = { path: page.path, statusCode: page.statusCode }
  if (page.statusCode < 200 || page.statusCode >= 300) {
    return { ...base, ok: false, reason: 'http' }
  }
  if (!page.body.includes(page.canaryFragment)) {
    return { ...base, ok: false, reason: 'canary' }
  }
  return { ...base, ok: true }
}

/**
 * @param {string} at ISO timestamp
 * @param {PageFetchSnapshot[]} pages
 * @returns {SyntheticProbeEvaluation}
 */
export function evaluateSyntheticProbe(at, pages) {
  const results = pages.map((page) => evaluatePageProbe(page))
  const success = results.every((r) => r.ok)
  return {
    at,
    executed: true,
    success,
    pages: results,
  }
}

/**
 * @param {string} at
 * @returns {{ at: string, executed: false, success: false, gap: true }}
 */
export function recordProbeGap(at) {
  return { at, executed: false, success: false, gap: true }
}
