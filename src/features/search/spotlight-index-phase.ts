/**
 * Faza pobierania indeksu Spotlight (E01, E03).
 */
export type SpotlightIndexPhase = 'idle' | 'initialLoad' | 'refreshing' | 'ready' | 'error'

export function spotlightIndexPhase(input: {
  open: boolean
  fetching: boolean
  hasPayload: boolean
  hasError: boolean
}): SpotlightIndexPhase {
  if (!input.open) return 'idle'
  if (input.fetching && !input.hasPayload) return 'initialLoad'
  if (input.fetching && input.hasPayload) return 'refreshing'
  if (input.hasError && !input.hasPayload) return 'error'
  if (input.hasPayload) return 'ready'
  return 'idle'
}

/** Odrzuć odpowiedź indeksu po nowszym żądaniu lub zamknięciu panelu (E01, AC23-B). */
export function shouldApplySpotlightIndexResponse(input: {
  requestId: number
  activeRequestId: number
  panelOpen: boolean
}): boolean {
  return input.panelOpen && input.requestId === input.activeRequestId
}
