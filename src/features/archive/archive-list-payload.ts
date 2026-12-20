import type { PostCard } from '@/features/content/to-card.ts'

export type ArchiveListPayload = {
  version: 1
  catalogTotal: number
  cards: PostCard[]
}

export function parseArchiveListPayload(data: unknown): ArchiveListPayload {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('version' in data) ||
    (data as ArchiveListPayload).version !== 1 ||
    !Array.isArray((data as ArchiveListPayload).cards)
  ) {
    throw new Error('Nieprawidłowa odpowiedź listy archiwum')
  }
  const payload = data as ArchiveListPayload
  if (typeof payload.catalogTotal !== 'number') {
    throw new Error('Nieprawidłowa odpowiedź listy archiwum')
  }
  return payload
}
