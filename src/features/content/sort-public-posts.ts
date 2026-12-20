import type { ValidatedPublishedPost } from './post-schema.ts'

export function sortPublicPosts(posts: ValidatedPublishedPost[]): ValidatedPublishedPost[] {
  return [...posts].sort((left, right) => {
    if (left.publishedAt !== right.publishedAt) {
      return left.publishedAt < right.publishedAt ? 1 : -1
    }
    return left.slug.localeCompare(right.slug, 'pl')
  })
}
