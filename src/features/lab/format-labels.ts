import type { PostFormat } from '../content/post-schema.ts'

const LABELS: Record<PostFormat, string> = {
  explainer: 'Wyjaśnienie',
  experiment: 'Eksperyment',
  analysis: 'Analiza',
  guide: 'Poradnik',
  essay: 'Esej',
}

export function formatLabel(format: PostFormat): string {
  return LABELS[format]
}
