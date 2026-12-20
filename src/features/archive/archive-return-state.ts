import { buildArchiveHref } from './build-archive-href.ts'
import { initialVisibleGridCount, parseVisibleGridParam } from './archive-layout.ts'
import type { PostCategory, PostFormat } from '@/features/content/post-labels.ts'

export const ARCHIVE_RETURN_STORAGE_KEY = 'zakrzewski.archive-return'

export type ArchiveReturnSnapshot = {
  categoryParam: string
  formatParam: string
  category: PostCategory | ''
  format: PostFormat | ''
  visibleGridCount: number
  returnSlug: string
}

export function archiveListKey(categoryParam: string, formatParam: string): string {
  return `${categoryParam}|${formatParam}`
}

export function snapshotMatchesList(
  snapshot: ArchiveReturnSnapshot,
  categoryParam: string,
  formatParam: string,
): boolean {
  return (
    archiveListKey(snapshot.categoryParam, snapshot.formatParam) ===
    archiveListKey(categoryParam, formatParam)
  )
}

/** Minimalna liczba widocznych kart siatki, by odsłonić kartę o danym slugu. */
export function visibleGridCountForSlug(
  gridSlugs: readonly string[],
  returnSlug: string,
  gridTotal: number,
): number | null {
  const index = gridSlugs.indexOf(returnSlug)
  if (index < 0) return null
  const needed = index + 1
  const initial = initialVisibleGridCount(gridTotal)
  if (needed <= initial) return initial
  return Math.min(needed, gridTotal)
}

export function resolveRestoreVisibleGridCount(options: {
  visibleParam: string
  gridTotal: number
  snapshot: ArchiveReturnSnapshot | null
  gridSlugs: readonly string[]
}): number {
  const initial = initialVisibleGridCount(options.gridTotal)
  const fromUrl = parseVisibleGridParam(options.visibleParam, options.gridTotal)

  let target = fromUrl
  if (options.snapshot) {
    target = Math.max(target, options.snapshot.visibleGridCount)
  }

  const returnSlug = options.snapshot?.returnSlug
  if (returnSlug) {
    const forSlug = visibleGridCountForSlug(options.gridSlugs, returnSlug, options.gridTotal)
    if (forSlug !== null) target = Math.max(target, forSlug)
  }

  return Math.min(Math.max(target, initial), options.gridTotal)
}

export function buildRestoreArchiveHref(
  category: PostCategory | '',
  format: PostFormat | '',
  visibleGridCount: number,
  gridTotal: number,
): string {
  const initial = initialVisibleGridCount(gridTotal)
  const visible = visibleGridCount > initial ? visibleGridCount : undefined
  return buildArchiveHref(category, format, visible)
}

export function parseArchiveReturnSnapshot(raw: string): ArchiveReturnSnapshot | null {
  try {
    const value = JSON.parse(raw) as unknown
    if (!value || typeof value !== 'object') return null
    const record = value as Record<string, unknown>
    const categoryParam = typeof record.categoryParam === 'string' ? record.categoryParam : ''
    const formatParam = typeof record.formatParam === 'string' ? record.formatParam : ''
    const category = typeof record.category === 'string' ? record.category : ''
    const format = typeof record.format === 'string' ? record.format : ''
    const returnSlug = typeof record.returnSlug === 'string' ? record.returnSlug : ''
    const visibleRaw = record.visibleGridCount
    const visibleGridCount =
      typeof visibleRaw === 'number' && Number.isFinite(visibleRaw)
        ? Math.max(0, Math.trunc(visibleRaw))
        : 0
    if (!returnSlug) return null
    return {
      categoryParam,
      formatParam,
      category: category as PostCategory | '',
      format: format as PostFormat | '',
      visibleGridCount,
      returnSlug,
    }
  } catch {
    return null
  }
}

export function serializeArchiveReturnSnapshot(snapshot: ArchiveReturnSnapshot): string {
  return JSON.stringify(snapshot)
}

export function readArchiveReturnSnapshot(): ArchiveReturnSnapshot | null {
  try {
    if (typeof sessionStorage === 'undefined') return null
    const raw = sessionStorage.getItem(ARCHIVE_RETURN_STORAGE_KEY)
    if (!raw) return null
    return parseArchiveReturnSnapshot(raw)
  } catch {
    return null
  }
}

export function writeArchiveReturnSnapshot(snapshot: ArchiveReturnSnapshot): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return false
    sessionStorage.setItem(ARCHIVE_RETURN_STORAGE_KEY, serializeArchiveReturnSnapshot(snapshot))
    return true
  } catch {
    return false
  }
}

export function clearArchiveReturnSnapshot(): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.removeItem(ARCHIVE_RETURN_STORAGE_KEY)
  } catch {
    // niedostępna pamięć sesji — ignoruj
  }
}
