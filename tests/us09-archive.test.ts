import { describe, expect, it } from 'vitest'
import { ARCHIVE_PAGE_SIZE } from '../src/features/archive/constants.ts'
import {
  canShowMore,
  initialVisibleGridCount,
  nextVisibleGridCount,
  slugOrderUnique,
  splitArchiveSections,
} from '../src/features/archive/archive-layout.ts'
import { toCard } from '../src/features/content/to-card.ts'
import type { ValidatedPublishedPost } from '../src/features/content/post-schema.ts'

function card(slug: string, index: number) {
  const post = {
    slug,
    title: `Tytuł ${slug}`,
    lead: 'Lead.',
    author: 'sebastian-zakrzewski',
    category: 'ai',
    format: 'explainer',
    publishedAt: `2026-12-${String(20 - index).padStart(2, '0')}`,
    cover: { file: 'okladka.webp', alt: 'Okładka.' },
  } as ValidatedPublishedPost & { slug: string }
  return toCard(post, 1)
}

function sectionsForCount(count: number, filters = false) {
  const cards = Array.from({ length: count }, (_, index) =>
    card(`wpis-${String(index + 1).padStart(2, '0')}`, index),
  )
  return splitArchiveSections(cards, filters)
}

describe('US09 · Przeglądanie archiwum (logika)', () => {
  it('AC09-P: 8 wpisów — wyróżnienie, pierwsza porcja 6, potem doładowanie ósmego', () => {
    const { featured, gridCards } = sectionsForCount(8)
    expect(featured?.slug).toBe('wpis-01')
    expect(gridCards).toHaveLength(7)

    let visible = initialVisibleGridCount(gridCards.length)
    expect(visible).toBe(6)
    expect(canShowMore(visible, gridCards.length)).toBe(true)

    visible = nextVisibleGridCount(visible, gridCards.length)
    expect(visible).toBe(7)
    expect(canShowMore(visible, gridCards.length)).toBe(false)

    const slugs = slugOrderUnique([featured!, ...gridCards.slice(0, visible)])
    expect(slugs).toHaveLength(8)
    expect(new Set(slugs).size).toBe(8)
    expect(slugs).toEqual([
      'wpis-01',
      'wpis-02',
      'wpis-03',
      'wpis-04',
      'wpis-05',
      'wpis-06',
      'wpis-07',
      'wpis-08',
    ])
  })

  it('AC09-N: pusty katalog — brak wyróżnienia i siatki', () => {
    const sections = sectionsForCount(0)
    expect(sections.featured).toBeNull()
    expect(sections.gridCards).toHaveLength(0)
    expect(initialVisibleGridCount(0)).toBe(0)
    expect(canShowMore(0, 0)).toBe(false)
  })

  it('AC09-B: 3 wpisy — para pod wyróżnieniem; 7 wpisów — pełna lista bez przycisku', () => {
    const three = sectionsForCount(3)
    expect(three.featured).not.toBeNull()
    expect(three.gridCards).toHaveLength(2)
    expect(three.pairUnderFeatured).toBe(true)

    const seven = sectionsForCount(7)
    expect(seven.gridCards).toHaveLength(6)
    const visible = initialVisibleGridCount(seven.gridCards.length)
    expect(visible).toBe(6)
    expect(canShowMore(visible, seven.gridCards.length)).toBe(false)
  })

  it('przy aktywnych filtrach wyróżnienie jest wyłączone', () => {
    const sections = sectionsForCount(5, true)
    expect(sections.featured).toBeNull()
    expect(sections.gridCards).toHaveLength(5)
    expect(sections.pairUnderFeatured).toBe(false)
  })

  it('ARCHIVE_PAGE_SIZE pozostaje równe 6', () => {
    expect(ARCHIVE_PAGE_SIZE).toBe(6)
  })
})
