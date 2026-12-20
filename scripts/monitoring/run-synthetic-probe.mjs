import { evaluateSyntheticProbe } from './probe-evaluator.mjs'

/** @typedef {import('./config.mjs').MonitoringConfig} MonitoringConfig */

/**
 * @param {string} baseUrl
 * @param {MonitoringConfig} config
 * @param {string} at ISO timestamp
 * @param {typeof fetch} [fetchImpl]
 */
export async function runSyntheticProbe(baseUrl, config, at, fetchImpl = fetch) {
  /** @type {import('./probe-evaluator.mjs').PageFetchSnapshot[]} */
  const pages = []

  for (const target of config.targets) {
    const url = new URL(target.path, baseUrl)
    let statusCode = 0
    let body = ''
    try {
      const response = await fetchImpl(url)
      statusCode = response.status
      body = await response.text()
    } catch {
      statusCode = 0
      body = ''
    }
    pages.push({
      path: target.path,
      statusCode,
      body,
      canaryFragment: target.canaryFragment,
    })
  }

  const requiredPaths = config.targets.map((t) => t.path)
  return evaluateSyntheticProbe(at, pages, requiredPaths)
}
