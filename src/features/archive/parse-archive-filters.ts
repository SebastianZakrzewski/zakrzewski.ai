import { POST_CATEGORIES, POST_FORMATS } from '@/features/content/post-schema.ts'
import type { PostCategory, PostFormat } from '@/features/content/post-labels.ts'

const CATEGORY_SET = new Set<string>(POST_CATEGORIES)
const FORMAT_SET = new Set<string>(POST_FORMATS)

export function parseArchiveFilterParams(
  categoryParam: string,
  formatParam: string,
): { category: PostCategory | ''; format: PostFormat | ''; hasActiveFilters: boolean } {
  const category = CATEGORY_SET.has(categoryParam) ? (categoryParam as PostCategory) : ''
  const format = FORMAT_SET.has(formatParam) ? (formatParam as PostFormat) : ''
  return {
    category,
    format,
    hasActiveFilters: Boolean(category || format),
  }
}
