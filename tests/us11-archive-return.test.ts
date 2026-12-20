import { describe, expect, it } from 'vitest'
import {
  archiveListKey,
  buildRestoreArchiveHref,
  parseArchiveReturnSnapshot,
  resolveRestoreVisibleGridCount,
  serializeArchiveReturnSnapshot,
  snapshotMatchesList,
  visibleGridCountForSlug,
} from '../src/features/archive/archive-return-state.ts'

describe('archive-return-state', () => {
  const gridSlugs = ['b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']

  it('archiveListKey rozróżnia pary parametrów', () => {
    expect(archiveListKey('ai', 'experiment')).not.toBe(archiveListKey('ai', ''))
  })

  it('visibleGridCountForSlug wymaga kolejnej porcji od siódmego slugu', () => {
    expect(visibleGridCountForSlug(gridSlugs, 'h', gridSlugs.length)).toBe(7)
    expect(visibleGridCountForSlug(gridSlugs, 'c', gridSlugs.length)).toBe(6)
  })

  it('resolveRestoreVisibleGridCount bierze max z URL i snapshota', () => {
    const snapshot = {
      categoryParam: 'ai',
      formatParam: 'experiment',
      category: 'ai' as const,
      format: 'experiment' as const,
      visibleGridCount: 8,
      returnSlug: 'h',
    }
    expect(
      resolveRestoreVisibleGridCount({
        visibleParam: '6',
        gridTotal: 8,
        snapshot,
        gridSlugs,
      }),
    ).toBe(8)
  })

  it('buildRestoreArchiveHref pomija widoczne przy wartości początkowej', () => {
    expect(buildRestoreArchiveHref('ai', 'experiment', 6, 12)).toBe(
      '/artykuly?kategoria=ai&format=experiment',
    )
    expect(buildRestoreArchiveHref('ai', 'experiment', 8, 12)).toBe(
      '/artykuly?kategoria=ai&format=experiment&widoczne=8',
    )
  })

  it('parseArchiveReturnSnapshot odrzuca uszkodzony JSON', () => {
    expect(parseArchiveReturnSnapshot('{not json')).toBeNull()
    expect(parseArchiveReturnSnapshot(JSON.stringify({ visibleGridCount: 3 }))).toBeNull()
  })

  it('snapshotMatchesList wymaga tych samych parametrów surowych', () => {
    const snapshot = {
      categoryParam: 'ai',
      formatParam: 'experiment',
      category: 'ai' as const,
      format: 'experiment' as const,
      visibleGridCount: 7,
      returnSlug: 'h',
    }
    expect(snapshotMatchesList(snapshot, 'ai', 'experiment')).toBe(true)
    expect(snapshotMatchesList(snapshot, 'ai', '')).toBe(false)
  })

  it('serializeArchiveReturnSnapshot jest odwracalny', () => {
    const snapshot = {
      categoryParam: '',
      formatParam: '',
      category: '' as const,
      format: '' as const,
      visibleGridCount: 7,
      returnSlug: 'us09-post-08',
    }
    const raw = serializeArchiveReturnSnapshot(snapshot)
    expect(parseArchiveReturnSnapshot(raw)).toEqual(snapshot)
  })
})
