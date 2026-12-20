import type { MetadataRoute } from 'next'
import { allowsSearchIndexing } from '@/features/seo/indexing.ts'
import { absoluteUrl } from '@/features/seo/site-url.ts'

export default function robots(): MetadataRoute.Robots {
  if (!allowsSearchIndexing()) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    }
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  }
}
