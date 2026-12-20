import type { SpotlightIndexPhase } from './spotlight-index-phase.ts'

export function spotlightStatusText(input: {
  phase: SpotlightIndexPhase
  trimmedQuery: string
  hitCount: number
  showSuggestions: boolean
}): string {
  const { phase, trimmedQuery, hitCount, showSuggestions } = input

  if (phase === 'initialLoad') return 'Ładowanie publikacji…'
  if (phase === 'refreshing') return 'Aktualizuję listę…'
  if (phase === 'error') return ''
  if (showSuggestions) return 'Proponowane lektury'
  if (trimmedQuery) return `${hitCount} wyników`
  return ''
}
