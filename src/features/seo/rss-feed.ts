import type { ValidatedPublishedPost } from '../content/post-schema.ts'
import { postHref } from '../content/post-href.ts'
import { absoluteUrl } from './site-url.ts'
import { xmlEscape } from './xml-escape.ts'

/** Stały identyfikator wpisu — nie zmienia się przy zmianie tytułu (US04 / F12). */
export function rssPostGuid(slug: string): string {
  return `tag:zakrzewski.ai,2026-12:${slug}`
}

export function buildRssFeed(
  posts: readonly ValidatedPublishedPost[],
  options?: { channelTitle?: string; channelDescription?: string },
): string {
  const channelTitle = options?.channelTitle ?? 'zakrzewski.ai'
  const channelDescription =
    options?.channelDescription ?? 'Publikacje Sebastiana Zakrzewskiego o sztucznej inteligencji.'

  const items = posts
    .map((post) => {
      const link = absoluteUrl(postHref(post.slug))
      const pubDate = new Date(`${post.publishedAt}T08:00:00.000Z`).toUTCString()
      const guid = rssPostGuid(post.slug)
      return `<item>
  <title>${xmlEscape(post.title)}</title>
  <link>${link}</link>
  <guid isPermaLink="false">${xmlEscape(guid)}</guid>
  <pubDate>${pubDate}</pubDate>
  <description>${xmlEscape(post.lead)}</description>
</item>`
    })
    .join('\n')

  const base = absoluteUrl('/')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>${xmlEscape(channelTitle)}</title>
  <link>${base}</link>
  <description>${xmlEscape(channelDescription)}</description>
  ${items}
</channel>
</rss>
`
}
