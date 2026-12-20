export function buildArchiveHref(category: string, format: string, visibleGrid?: number): string {
  const params = new URLSearchParams()
  if (category) params.set('kategoria', category)
  if (format) params.set('format', format)
  if (visibleGrid !== undefined && Number.isFinite(visibleGrid) && visibleGrid > 0) {
    params.set('widoczne', String(Math.trunc(visibleGrid)))
  }
  const query = params.toString()
  return query ? `/artykuly?${query}` : '/artykuly'
}
