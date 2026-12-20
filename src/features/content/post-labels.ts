import type { PostCategory, PostFormat } from './post-schema.ts'

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  ai: 'AI',
  technology: 'Technologia',
  business: 'Biznes',
}

export const FORMAT_LABELS: Record<PostFormat, string> = {
  explainer: 'Wyjaśnienie',
  experiment: 'Eksperyment',
  analysis: 'Analiza',
  guide: 'Poradnik',
  essay: 'Esej',
}

export const SERIES_LABELS = {
  laboratory: 'Laboratorium',
} as const
