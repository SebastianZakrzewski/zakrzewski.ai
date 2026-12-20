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
 * @param {string} body
 * @param {string} slug
 * @param {string} expectedTitleFragment
 * @param {string} [forbiddenTitleFragment]
 */
export function verifySearchIndexRecord(body, slug, expectedTitleFragment, forbiddenTitleFragment) {
  const data = JSON.parse(body)
  if (!Array.isArray(data.records)) return false
  const record = data.records.find((row) => row.slug === slug)
  if (!record || typeof record.title !== 'string') return false
  if (forbiddenTitleFragment && record.title.includes(forbiddenTitleFragment)) return false
  return record.title.includes(expectedTitleFragment)
}

/**
 * @param {{
 *   baseUrl: string,
 *   articlePath: string,
 *   articleTitleFragment: string,
 *   forbiddenArticleFragment?: string,
 *   indexSlug?: string,
 *   indexTitleFragment?: string,
 *   forbiddenIndexTitleFragment?: string,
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

  const articleHasTitle =
    article.status === 200 && article.body.includes(options.articleTitleFragment)
  const articleLacksForbidden =
    !options.forbiddenArticleFragment ||
    (article.status === 200 && !article.body.includes(options.forbiddenArticleFragment))

  let indexOk = false
  if (index && index.status === 200) {
    const slug = options.indexSlug ?? options.articlePath.split('/').pop() ?? ''
    const titleFragment = options.indexTitleFragment ?? options.articleTitleFragment
    indexOk = verifySearchIndexRecord(
      index.body,
      slug,
      titleFragment,
      options.forbiddenIndexTitleFragment,
    )
  }

  const checks = {
    homeOk: home.status === 200 && home.body.includes(homeTagline),
    articleOk: articleHasTitle && articleLacksForbidden,
    indexOk,
    indexPath,
  }

  return {
    checks,
    ok: checks.homeOk && checks.articleOk && checks.indexOk,
    pages: { home, article, index },
  }
}
