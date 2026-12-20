import { publicPosts } from '@/features/content/generated/content-build.ts'
import { postHref } from '@/features/content/post-href.ts'

function siteUrl(): string {
  return process.env.SITE_URL ?? 'http://127.0.0.1:3199'
}

function xmlEscape(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function GET(): Response {
  const base = siteUrl()
  const items = publicPosts
    .map((post) => {
      const link = `${base}${postHref(post.slug)}`
      const pubDate = new Date(`${post.publishedAt}T08:00:00.000Z`).toUTCString()
      return `<item>
  <title>${xmlEscape(post.title)}</title>
  <link>${link}</link>
  <guid isPermaLink="true">${link}</guid>
  <pubDate>${pubDate}</pubDate>
  <description>${xmlEscape(post.lead)}</description>
</item>`
    })
    .join('\n')

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>zakrzewski.ai</title>
  <link>${base}/</link>
  <description>Publikacje testowe zestawu T05.</description>
  ${items}
</channel>
</rss>
`

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
