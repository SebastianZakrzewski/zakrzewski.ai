import type { SearchIndexPayload } from '../content/search-index.ts'

let cachedPath: string | null = null
let cachedPayload: SearchIndexPayload | null = null
let inflight: Promise<SearchIndexPayload> | null = null
let inflightPath: string | null = null

function parsePayload(data: unknown): SearchIndexPayload {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('version' in data) ||
    (data as SearchIndexPayload).version !== 1 ||
    !Array.isArray((data as SearchIndexPayload).records)
  ) {
    throw new Error('Nieprawidłowy indeks wyszukiwania')
  }
  return data as SearchIndexPayload
}

export function resetSearchIndexClientCache(): void {
  cachedPath = null
  cachedPayload = null
  inflight = null
  inflightPath = null
}

export async function fetchSearchIndex(indexPath: string): Promise<SearchIndexPayload> {
  if (cachedPayload && cachedPath === indexPath) {
    return cachedPayload
  }

  if (inflight && inflightPath === indexPath) {
    return inflight
  }

  inflightPath = indexPath
  inflight = fetch(indexPath)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Indeks niedostępny (${response.status})`)
      }
      return response.json()
    })
    .then((json) => {
      const payload = parsePayload(json)
      cachedPath = indexPath
      cachedPayload = payload
      inflight = null
      inflightPath = null
      return payload
    })
    .catch((error) => {
      inflight = null
      inflightPath = null
      throw error
    })

  return inflight
}
