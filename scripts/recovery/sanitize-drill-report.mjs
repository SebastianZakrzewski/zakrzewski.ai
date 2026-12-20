/**
 * @param {unknown} report
 */
export function sanitizeDrillReport(report) {
  if (!report || typeof report !== 'object') return report
  const copy = structuredClone(report)
  if (copy.httpProbe?.pages) {
    for (const page of Object.values(copy.httpProbe.pages)) {
      if (page && typeof page === 'object' && 'body' in page) {
        const body = String(page.body)
        page.bodyBytes = body.length
        delete page.body
      }
    }
  }
  return copy
}
