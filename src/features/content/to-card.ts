import { postHref } from './post-href.ts'
import { publicCoverUrl } from './public-cover-url.ts'
import type { EXPERIMENT_STAGES, ValidatedPublishedPost } from './post-schema.ts'

export type PostCard = {
  slug: string
  title: string
  lead: string
  href: string
  minutes: number
  category: ValidatedPublishedPost['category']
  format: ValidatedPublishedPost['format']
  series?: ValidatedPublishedPost['series']
  experimentStage?: (typeof EXPERIMENT_STAGES)[number]
  experimentQuestion?: string
  coverUrl: string
  coverAlt: string
  coverCrop?: string
}

export function toCard(post: ValidatedPublishedPost, minutes: number): PostCard {
  return {
    slug: post.slug,
    title: post.title,
    lead: post.lead,
    href: postHref(post.slug),
    minutes,
    category: post.category,
    format: post.format,
    series: post.series,
    experimentStage: post.experiment?.stage,
    experimentQuestion: post.experiment?.question,
    coverUrl: publicCoverUrl(post.slug, post.cover.file),
    coverAlt: post.cover.alt,
    coverCrop: post.cover.coverCrop,
  }
}
