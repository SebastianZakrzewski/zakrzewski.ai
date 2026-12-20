/**
 * @param {string} baseUrl
 * @param {string} path
 * @param {typeof fetch} fetchImpl
 */
async function fetchText(baseUrl, path, fetchImpl) {
  const url = new URL(path, baseUrl).toString()
  const response = await fetchImpl(url)
  const body = await response.text()
  return { url, status: response.status, body }
}

/**
 * @param {string} html
 */
export function extractSearchIndexPath(html) {
  const match = html.match(/\/search\/index\.[a-f0-9]+\.json/)
  return match?.[0] ?? null
}

/**
 * @param {{
 *   baseUrl: string,
 *   articlePath: string,
 *   articleTitleFragment: string,
 *   homeTagline?: string,
 *   fetchImpl?: typeof fetch,
 * }} options
 */
export async function probeReleaseSurfaces(options) {
  const fetchImpl = options.fetchImpl ?? fetch
  const homeTagline = options.homeTagline ?? 'Zrozumieć AI. Zrozumieć przyszłość.'
  const home = await fetchText(options.baseUrl, '/', fetchImpl)
  const article = await fetchText(options.baseUrl, options.articlePath, fetchImpl)
  const indexPath = extractSearchIndexPath(home.body) ?? extractSearchIndexPath(article.body)
  let index = null
  if (indexPath) {
    index = await fetchText(options.baseUrl, indexPath, fetchImpl)
  }

  const checks = {
    homeOk: home.status === 200 && home.body.includes(homeTagline),
    articleOk: article.status === 200 && article.body.includes(options.articleTitleFragment),
    indexOk: Boolean(index && index.status === 200 && index.body.includes('"records"')),
    indexPath,
  }

  return {
    checks,
    ok: checks.homeOk && checks.articleOk && checks.indexOk,
    pages: { home, article, index },
  }
}
