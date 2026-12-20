/**
 * @param {unknown} pages
 */
function stripPageBodies(pages) {
  if (!pages || typeof pages !== 'object') return
  for (const page of Object.values(pages)) {
    if (page && typeof page === 'object' && 'body' in page) {
      page.bodyBytes = String(page.body).length
      delete page.body
    }
  }
}

/**
 * @param {unknown} report
 */
export function sanitizeDrillReport(report) {
  if (!report || typeof report !== 'object') return report
  const copy = structuredClone(report)
  if (copy.httpProbe?.pages) {
    stripPageBodies(copy.httpProbe.pages)
  }
  if (copy.httpProbe?.releaseBLive?.pages) {
    stripPageBodies(copy.httpProbe.releaseBLive.pages)
  }
  if (copy.httpProbe?.releaseAAfterSwitch?.pages) {
    stripPageBodies(copy.httpProbe.releaseAAfterSwitch.pages)
  }
  return copy
}
