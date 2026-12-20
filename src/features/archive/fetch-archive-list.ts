import { parseArchiveListPayload, type ArchiveListPayload } from './archive-list-payload.ts'

export async function fetchArchiveList(
  categoryParam: string,
  formatParam: string,
  signal?: AbortSignal,
): Promise<ArchiveListPayload> {
  const params = new URLSearchParams()
  if (categoryParam) params.set('kategoria', categoryParam)
  if (formatParam) params.set('format', formatParam)
  const query = params.toString()
  const path = query ? `/api/archive/list?${query}` : '/api/archive/list'

  const response = await fetch(path, { signal, cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Lista niedostępna (${response.status})`)
  }
  return parseArchiveListPayload(await response.json())
}

export function archiveListFilterKey(categoryParam: string, formatParam: string): string {
  return `${categoryParam}|${formatParam}`
}
