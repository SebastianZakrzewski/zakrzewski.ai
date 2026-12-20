import type { MetadataRoute } from 'next'
import { publicPosts } from '@/features/content/generated/content-build.ts'
import { postHref } from '@/features/content/post-href.ts'

function siteUrl(): string {
  return process.env.SITE_URL ?? 'http://127.0.0.1:3199'
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: new Date('2026-12-20') },
    { url: `${base}/artykuly`, lastModified: new Date('2026-12-20') },
    { url: `${base}/laboratorium`, lastModified: new Date('2026-12-20') },
    { url: `${base}/o-mnie`, lastModified: new Date('2026-12-20') },
    { url: `${base}/polityka-prywatnosci`, lastModified: new Date('2026-12-20') },
  ]

  const articles = publicPosts.map((post) => ({
    url: `${base}${postHref(post.slug)}`,
    lastModified: new Date(post.updatedAt ?? post.publishedAt),
  }))

  return [...staticPages, ...articles]
}
