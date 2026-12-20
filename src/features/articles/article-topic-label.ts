import { CATEGORY_LABELS, SERIES_LABELS } from '../content/post-labels.ts'
import type { ValidatedPublishedPost } from '../content/post-schema.ts'

export function articleTopicLabel(post: ValidatedPublishedPost): string {
  if (post.series) {
    return SERIES_LABELS[post.series]
  }
  return CATEGORY_LABELS[post.category]
}
