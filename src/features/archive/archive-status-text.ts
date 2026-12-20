import type { ArchiveListPhase } from './archive-list-phase.ts'
import { formatArchiveResultCount } from './format-archive-result-count.ts'

export function archiveStatusText(input: {
  phase: ArchiveListPhase
  matchCount: number
  announceSuccess: boolean
}): string {
  const { phase, matchCount, announceSuccess } = input

  if (phase === 'initialLoad') return 'Ładowanie publikacji…'
  if (phase === 'refreshing') return 'Aktualizuję listę…'
  if (phase === 'error') return ''
  if (announceSuccess) {
    return `Lista została zaktualizowana. ${formatArchiveResultCount(matchCount)}`
  }
  return ''
}
