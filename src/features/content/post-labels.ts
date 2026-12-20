export const POST_CATEGORIES = ['ai', 'technology', 'business'] as const
export const POST_FORMATS = ['explainer', 'experiment', 'analysis', 'guide', 'essay'] as const

export type PostCategory = (typeof POST_CATEGORIES)[number]
export type PostFormat = (typeof POST_FORMATS)[number]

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

export function categoryLabel(category: PostCategory): string {
  return CATEGORY_LABELS[category]
}

export function formatLabel(format: PostFormat): string {
  return FORMAT_LABELS[format]
}
