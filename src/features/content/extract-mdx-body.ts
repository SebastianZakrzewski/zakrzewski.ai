export function extractMdxBody(source: string): string {
  const marker = source.indexOf('\n## ')
  if (marker === -1) {
    const exportEnd = source.indexOf('\n}\n')
    if (exportEnd === -1) return ''
    return source.slice(exportEnd + 3).trim()
  }
  return source.slice(marker + 1).trim()
}
