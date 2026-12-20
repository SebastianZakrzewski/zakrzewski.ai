/** @typedef {{ path: string, statusCode: number, body: string, canaryFragment: string }} PageFetchSnapshot */

/** @typedef {{
  path: string,
  ok: boolean,
  reason?: 'http' | 'canary' | 'missing',
  statusCode: number,
}} PageProbeResult */

/** @typedef {{
  at: string,
  executed: true,
  success: boolean,
  pages: PageProbeResult[],
  incomplete?: boolean,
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
 * @param {string[]} [requiredTargetPaths]
 * @returns {SyntheticProbeEvaluation}
 */
export function evaluateSyntheticProbe(at, pages, requiredTargetPaths = []) {
  const required = requiredTargetPaths.length > 0 ? requiredTargetPaths : pages.map((p) => p.path)

  if (pages.length === 0 || required.length === 0) {
    return {
      at,
      executed: true,
      success: false,
      pages: [],
      incomplete: true,
    }
  }

  /** @type {PageProbeResult[]} */
  const results = []
  for (const path of required) {
    const snapshot = pages.find((p) => p.path === path)
    if (!snapshot) {
      results.push({ path, statusCode: 0, ok: false, reason: 'missing' })
      continue
    }
    results.push(evaluatePageProbe(snapshot))
  }

  const success = results.length === required.length && results.every((r) => r.ok)
  return {
    at,
    executed: true,
    success,
    pages: results,
    incomplete: results.some((r) => r.reason === 'missing'),
  }
}

/**
 * @param {string} at
 * @returns {{ at: string, executed: false, success: false, gap: true }}
 */
export function recordProbeGap(at) {
  return { at, executed: false, success: false, gap: true }
}
