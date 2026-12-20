import { toCard, type PostCard } from '../content/to-card.ts'
import type { ValidatedPublishedPost } from '../content/post-schema.ts'
import { experimentLinkLabel, experimentStatusLabel } from './experiment-labels.ts'

export type FeaturedLabExperiment = PostCard & {
  question: string
  statusLabel: string
  linkLabel: string
}

export type LabSeriesView = {
  featured: FeaturedLabExperiment | null
  more: PostCard[]
}

export function buildLabSeriesView(
  posts: ValidatedPublishedPost[],
  minutesBySlug: Record<string, number>,
): LabSeriesView {
  const labPosts = posts.filter((post) => post.series === 'laboratory')
  const featuredPost = labPosts.find((post) => post.format === 'experiment')
  const cards = labPosts.map((post) => toCard(post, minutesBySlug[post.slug] ?? 1))

  if (!featuredPost?.experiment) {
    return { featured: null, more: cards }
  }

  const featuredCard = toCard(featuredPost, minutesBySlug[featuredPost.slug] ?? 1)
  const stage = featuredPost.experiment.stage

  return {
    featured: {
      ...featuredCard,
      question: featuredPost.experiment.question,
      statusLabel: experimentStatusLabel(stage),
      linkLabel: experimentLinkLabel(stage),
    },
    more: cards.filter((card) => card.slug !== featuredPost.slug),
  }
}
