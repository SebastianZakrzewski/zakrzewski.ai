import { filterPostCards } from '@/features/content/filter-post-cards.ts'
import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import type { ArchiveListPayload } from '@/features/archive/archive-list-payload.ts'

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const categoryParam = url.searchParams.get('kategoria') ?? ''
  const formatParam = url.searchParams.get('format') ?? ''
  const cards = listPublicPostCards()
  const filtered = filterPostCards(cards, categoryParam, formatParam)
  const payload: ArchiveListPayload = {
    version: 1,
    catalogTotal: cards.length,
    cards: filtered,
  }
  return Response.json(payload)
}
