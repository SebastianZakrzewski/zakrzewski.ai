import type { PostCard } from '@/features/content/to-card.ts'

export type ArchiveListSession = {
  filterKey: string
  cards: PostCard[]
  catalogTotal: number
}

let session: ArchiveListSession | null = null

export function readArchiveListSession(): ArchiveListSession | null {
  return session
}

export function writeArchiveListSession(next: ArchiveListSession): void {
  session = next
}

export function resetArchiveListSession(): void {
  session = null
}

/** Zachowaj poprzednią listę podczas soft nawigacji po zmianie filtrów (E01). */
export function initialArchiveDisplayCards(filterKey: string, serverCards: PostCard[]): PostCard[] {
  if (session && session.filterKey !== filterKey && session.cards.length > 0) {
    return session.cards
  }
  return serverCards
}
