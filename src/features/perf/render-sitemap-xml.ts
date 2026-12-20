import type { ValidatedPublishedPost } from '../content/post-schema.ts'
import { postHref } from '../content/post-href.ts'

/** Ten sam układ co `src/app/sitemap.ts` — do weryfikacji N12 bez importu generated. */
export function buildSitemapEntries(
  publicPosts: readonly ValidatedPublishedPost[],
  siteUrl: string,
): Array<{ url: string; lastModified: string }> {
  const base = siteUrl.replace(/\/$/, '')
  const staticPages = [
    { path: '/', lastModified: '2026-12-20' },
    { path: '/artykuly', lastModified: '2026-12-20' },
    { path: '/laboratorium', lastModified: '2026-12-20' },
    { path: '/o-mnie', lastModified: '2026-12-20' },
    { path: '/polityka-prywatnosci', lastModified: '2026-12-20' },
  ]
  return [
    ...staticPages.map((page) => ({
      url: `${base}${page.path}`,
      lastModified: page.lastModified,
    })),
    ...publicPosts.map((post) => ({
      url: `${base}${postHref(post.slug)}`,
      lastModified: post.updatedAt ?? post.publishedAt,
    })),
  ]
}

export function renderSitemapXml(
  publicPosts: readonly ValidatedPublishedPost[],
  siteUrl: string,
): string {
  const entries = buildSitemapEntries(publicPosts, siteUrl)
  const body = entries
    .map((entry) => `  <url><loc>${entry.url}</loc><lastmod>${entry.lastModified}</lastmod></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
}

export function countArticleSlugsInSitemapXml(xml: string): number {
  const matches = xml.match(/<loc>[^<]*\/artykuly\/[^/<]+<\/loc>/g) ?? []
  const slugs = new Set(
    matches.map((line) => {
      const url = line.replace('<loc>', '').replace('</loc>', '')
      return url.split('/').pop() ?? ''
    }),
  )
  slugs.delete('')
  return slugs.size
}
