import type { ValidatedPublishedPost } from '../content/post-schema.ts'
import { publicCoverUrl } from '../content/public-cover-url.ts'
import { postHref } from '../content/post-href.ts'
import { authorPersonJsonLd } from './author.ts'
import { absoluteUrl } from './site-url.ts'

export function articleJsonLd(slug: string, post: ValidatedPublishedPost): Record<string, unknown> {
  const url = absoluteUrl(postHref(slug))
  const person = authorPersonJsonLd()
  const published = `${post.publishedAt}T08:00:00+00:00`
  const modified = post.updatedAt ? `${post.updatedAt}T08:00:00+00:00` : published

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.lead,
    url,
    mainEntityOfPage: url,
    datePublished: published,
    dateModified: modified,
    image: absoluteUrl(publicCoverUrl(slug, post.cover.file)),
    author: person,
    publisher: {
      '@type': 'Organization',
      name: 'zakrzewski.ai',
      url: absoluteUrl('/'),
    },
  }
}
