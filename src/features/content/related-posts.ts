import { publicPosts } from './generated/content-build.ts'
import type { ValidatedPublishedPost } from './post-schema.ts'

function sharedTagCount(left: ValidatedPublishedPost, right: ValidatedPublishedPost): number {
  const rightTags = new Set(right.tags)
  return left.tags.filter((tag) => rightTags.has(tag)).length
}

function catalogIndex(slug: string): number {
  const index = publicPosts.findIndex((post) => post.slug === slug)
  return index === -1 ? Number.MAX_SAFE_INTEGER : index
}

/** Kolejność: wspólne tagi, kategoria, potem najnowsze wpisy z katalogu. */
export function relatedPosts(slug: string, limit = 2): ValidatedPublishedPost[] {
  const current = publicPosts.find((post) => post.slug === slug)
  if (!current || limit <= 0) return []

  const candidates = publicPosts.filter((post) => post.slug !== slug)
  const ranked = candidates
    .map((post) => {
      const tagScore = sharedTagCount(current, post)
      const categoryScore = post.category === current.category ? 1 : 0
      const score = tagScore * 100 + categoryScore * 10
      return { post, score, index: catalogIndex(post.slug) }
    })
    .sort((left, right) => {
      if (left.score !== right.score) return right.score - left.score
      return left.index - right.index
    })

  const seen = new Set<string>()
  const result: ValidatedPublishedPost[] = []
  for (const item of ranked) {
    if (seen.has(item.post.slug)) continue
    seen.add(item.post.slug)
    result.push(item.post)
    if (result.length >= limit) break
  }
  return result
}
