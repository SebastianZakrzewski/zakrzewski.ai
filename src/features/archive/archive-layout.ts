import type { PostCard } from '@/features/content/to-card.ts'
import { ARCHIVE_PAGE_SIZE } from './constants.ts'

export type ArchiveSections = {
  featured: PostCard | null
  /** Karty siatki bez wyróżnienia (przy filtrach — cała lista). */
  gridCards: PostCard[]
  /** Dwie karty pod wyróżnieniem — układ pary na desktopie. */
  pairUnderFeatured: boolean
}

export function splitArchiveSections(
  cards: PostCard[],
  hasActiveFilters: boolean,
): ArchiveSections {
  if (hasActiveFilters || cards.length === 0) {
    return {
      featured: null,
      gridCards: cards,
      pairUnderFeatured: false,
    }
  }
  const featured = cards[0]!
  const gridCards = cards.slice(1)
  return {
    featured,
    gridCards,
    pairUnderFeatured: gridCards.length === 2,
  }
}

export function initialVisibleGridCount(gridTotal: number): number {
  return Math.min(ARCHIVE_PAGE_SIZE, gridTotal)
}

export function canShowMore(visibleCount: number, gridTotal: number): boolean {
  return visibleCount < gridTotal
}

export function nextVisibleGridCount(visibleCount: number, gridTotal: number): number {
  return Math.min(visibleCount + ARCHIVE_PAGE_SIZE, gridTotal)
}

/** Odczyt liczby widocznych kart siatki z parametru URL; nieznane wartości są pomijane. */
export function parseVisibleGridParam(param: string, gridTotal: number): number {
  const initial = initialVisibleGridCount(gridTotal)
  const trimmed = param.trim()
  if (!trimmed) return initial
  const parsed = Number.parseInt(trimmed, 10)
  if (!Number.isFinite(parsed) || parsed < initial) return initial
  return Math.min(parsed, gridTotal)
}

export function slugOrderUnique(cards: PostCard[]): string[] {
  const slugs: string[] = []
  const seen = new Set<string>()
  for (const card of cards) {
    if (seen.has(card.slug)) continue
    seen.add(card.slug)
    slugs.push(card.slug)
  }
  return slugs
}
