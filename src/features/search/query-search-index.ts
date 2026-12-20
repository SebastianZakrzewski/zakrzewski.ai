import type { SearchIndexRecord } from '../content/search-index.ts'
import { normalizeSearchText } from './normalize-search-text.ts'

export const SEARCH_RANK_TITLE = 0
export const SEARCH_RANK_TAGS = 1
export const SEARCH_RANK_TEXT = 2

export type SearchMatchRank =
  typeof SEARCH_RANK_TITLE | typeof SEARCH_RANK_TAGS | typeof SEARCH_RANK_TEXT

export type SearchIndexHit = {
  slug: string
  title: string
  label: string
  minutes: number
  cover?: string
  rank: SearchMatchRank
}

function recordMatchesField(
  record: SearchIndexRecord,
  normalizedQuery: string,
  field: 'title' | 'tags' | 'text',
): boolean {
  if (field === 'title') {
    return normalizeSearchText(record.title).includes(normalizedQuery)
  }
  if (field === 'tags') {
    return record.tags.some((tag) => normalizeSearchText(tag).includes(normalizedQuery))
  }
  return normalizeSearchText(record.text).includes(normalizedQuery)
}

function bestRankForRecord(
  record: SearchIndexRecord,
  normalizedQuery: string,
): SearchMatchRank | null {
  if (recordMatchesField(record, normalizedQuery, 'title')) return SEARCH_RANK_TITLE
  if (recordMatchesField(record, normalizedQuery, 'tags')) return SEARCH_RANK_TAGS
  if (recordMatchesField(record, normalizedQuery, 'text')) return SEARCH_RANK_TEXT
  return null
}

function catalogIndex(slug: string, catalogOrder: readonly string[]): number {
  const index = catalogOrder.indexOf(slug)
  return index === -1 ? Number.MAX_SAFE_INTEGER : index
}

export function searchIndexRecords(
  records: readonly SearchIndexRecord[],
  rawQuery: string,
  catalogOrder: readonly string[],
): SearchIndexHit[] {
  const normalizedQuery = normalizeSearchText(rawQuery)
  if (!normalizedQuery) {
    const bySlug = new Map(records.map((record) => [record.slug, record]))
    return catalogOrder
      .map((slug) => bySlug.get(slug))
      .filter((record): record is SearchIndexRecord => record !== undefined)
      .map((record) => ({
        slug: record.slug,
        title: record.title,
        label: record.label,
        minutes: record.minutes,
        cover: record.cover,
        rank: SEARCH_RANK_TITLE,
      }))
  }

  const bestBySlug = new Map<string, { record: SearchIndexRecord; rank: SearchMatchRank }>()

  for (const record of records) {
    const rank = bestRankForRecord(record, normalizedQuery)
    if (rank === null) continue
    const existing = bestBySlug.get(record.slug)
    if (!existing || rank < existing.rank) {
      bestBySlug.set(record.slug, { record, rank })
    }
  }

  return [...bestBySlug.values()]
    .map(({ record, rank }) => ({
      slug: record.slug,
      title: record.title,
      label: record.label,
      minutes: record.minutes,
      cover: record.cover,
      rank,
    }))
    .sort((left, right) => {
      if (left.rank !== right.rank) return left.rank - right.rank
      return catalogIndex(left.slug, catalogOrder) - catalogIndex(right.slug, catalogOrder)
    })
}
