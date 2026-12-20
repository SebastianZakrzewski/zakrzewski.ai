/**
 * Faza pobierania listy archiwum (E01, E03) — analogicznie do Spotlight.
 */
export type ArchiveListPhase = 'idle' | 'initialLoad' | 'refreshing' | 'ready' | 'error'

export function archiveListPhase(input: {
  fetching: boolean
  hasDisplayedCards: boolean
  hasError: boolean
  awaitingFirstPayload: boolean
}): ArchiveListPhase {
  if (input.fetching && input.awaitingFirstPayload) return 'initialLoad'
  if (input.fetching && input.hasDisplayedCards) return 'refreshing'
  if (input.hasError && input.awaitingFirstPayload) return 'error'
  if (!input.awaitingFirstPayload) return 'ready'
  return 'idle'
}

/** Odrzuć odpowiedź po nowszym żądaniu lub zmianie filtrów (AC12-B). */
export function shouldApplyArchiveListResponse(input: {
  requestId: number
  activeRequestId: number
  requestFilterKey: string
  activeFilterKey: string
}): boolean {
  return (
    input.requestId === input.activeRequestId && input.requestFilterKey === input.activeFilterKey
  )
}
