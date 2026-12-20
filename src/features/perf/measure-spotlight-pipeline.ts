import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import type { SearchIndexPayload } from '../content/search-index.ts'
import { searchIndexRecords } from '../search/query-search-index.ts'

export type SpotlightPipelineTiming = {
  fetchMs: number
  parseMs: number
  queryToHitsMs: number
  totalMs: number
  hitCount: number
  indexBytes: number
}

/**
 * Symuluje pobranie indeksu (fetch), parse JSON i zapytanie do listy wyników — bez UI.
 * `fetchIndex` powinno odpowiadać rzeczywistemu HTTP (np. lokalny serwer plików).
 */
export async function measureSpotlightPipeline(
  fetchIndex: () => Promise<unknown>,
  query: string,
  catalogOrder: readonly string[],
): Promise<SpotlightPipelineTiming> {
  const fetchStarted = performance.now()
  const raw = await fetchIndex()
  const fetchMs = performance.now() - fetchStarted

  const parseStarted = performance.now()
  const bodyText = typeof raw === 'string' ? raw : JSON.stringify(raw)
  const payload = JSON.parse(bodyText) as SearchIndexPayload
  const records = payload.records
  const parseMs = performance.now() - parseStarted
  const indexBytes = Buffer.byteLength(bodyText, 'utf8')

  const queryStarted = performance.now()
  const hits = searchIndexRecords(records, query, catalogOrder)
  const queryToHitsMs = performance.now() - queryStarted

  return {
    fetchMs: Number(fetchMs.toFixed(3)),
    parseMs: Number(parseMs.toFixed(3)),
    queryToHitsMs: Number(queryToHitsMs.toFixed(3)),
    totalMs: Number((fetchMs + parseMs + queryToHitsMs).toFixed(3)),
    hitCount: hits.length,
    indexBytes,
  }
}

export function measureSpotlightPipelineFromFile(
  indexPath: string,
  query: string,
  catalogOrder: readonly string[],
): SpotlightPipelineTiming {
  const body = readFileSync(indexPath, 'utf8')
  const fetchStarted = performance.now()
  const fetched = body
  const fetchMs = performance.now() - fetchStarted
  const parseStarted = performance.now()
  const payload = JSON.parse(fetched) as SearchIndexPayload
  const parseMs = performance.now() - parseStarted
  const queryStarted = performance.now()
  const hits = searchIndexRecords(payload.records, query, catalogOrder)
  const queryToHitsMs = performance.now() - queryStarted
  return {
    fetchMs: Number(fetchMs.toFixed(3)),
    parseMs: Number(parseMs.toFixed(3)),
    queryToHitsMs: Number(queryToHitsMs.toFixed(3)),
    totalMs: Number((fetchMs + parseMs + queryToHitsMs).toFixed(3)),
    hitCount: hits.length,
    indexBytes: Buffer.byteLength(body),
  }
}
