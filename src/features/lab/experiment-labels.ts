import type { EXPERIMENT_STAGES } from '../content/post-schema.ts'

export function experimentStatusLabel(stage: (typeof EXPERIMENT_STAGES)[number]): string {
  return stage === 'plan' ? 'Plan eksperymentu' : 'Wyniki eksperymentu'
}

export function experimentLinkLabel(stage: (typeof EXPERIMENT_STAGES)[number]): string {
  return stage === 'plan' ? 'Zobacz plan' : 'Zobacz wyniki'
}
