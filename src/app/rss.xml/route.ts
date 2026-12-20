import { publicPosts } from '@/features/content/generated/content-build.ts'
import { buildRssFeed } from '@/features/seo/rss-feed.ts'

export function GET(): Response {
  const body = buildRssFeed(publicPosts)

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
