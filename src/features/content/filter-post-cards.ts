import { POST_CATEGORIES, POST_FORMATS } from './post-schema.ts'
import type { PostCard } from './to-card.ts'

const CATEGORY_SET = new Set<string>(POST_CATEGORIES)
const FORMAT_SET = new Set<string>(POST_FORMATS)

export function filterPostCards(
  cards: PostCard[],
  categoryParam: string,
  formatParam: string,
): PostCard[] {
  const category = CATEGORY_SET.has(categoryParam) ? categoryParam : ''
  const format = FORMAT_SET.has(formatParam) ? formatParam : ''
  return cards.filter((card) => {
    if (category && card.category !== category) return false
    if (format && card.format !== format) return false
    return true
  })
}
