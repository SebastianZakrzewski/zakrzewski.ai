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

export function categoryLabel(category: PostCategory): string {
  return CATEGORY_LABELS[category]
}

export function formatLabel(format: PostFormat): string {
  return FORMAT_LABELS[format]
}
