import { POST_CATEGORIES, POST_FORMATS } from '@/features/content/post-schema.ts'

const CATEGORY_SET = new Set<string>(POST_CATEGORIES)
const FORMAT_SET = new Set<string>(POST_FORMATS)

export function parseArchiveFilterParams(
  categoryParam: string,
  formatParam: string,
): { category: string; format: string; hasActiveFilters: boolean } {
  const category = CATEGORY_SET.has(categoryParam) ? categoryParam : ''
  const format = FORMAT_SET.has(formatParam) ? formatParam : ''
  return {
    category,
    format,
    hasActiveFilters: Boolean(category || format),
  }
}
