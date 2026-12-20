import { describe, expect, it } from 'vitest'
import {
  countArticleSlugsInSitemapXml,
  renderSitemapXml,
} from '../src/features/perf/render-sitemap-xml.ts'

describe('US25 · mapa witryny N12', () => {
  it('XML zawiera tyle slugów artykułów co katalog publiczny', () => {
    const posts = [
      {
        status: 'published' as const,
        slug: 'alfa',
        title: 'Alfa',
        lead: 'L',
        author: 'sebastian-zakrzewski' as const,
        category: 'ai' as const,
        format: 'explainer' as const,
        tags: [],
        publishedAt: '2026-12-01',
        cover: { file: 'a.webp', alt: 'A' },
        sources: [],
        file: 'index.mdx',
      },
      {
        status: 'published' as const,
        slug: 'beta',
        title: 'Beta',
        lead: 'L',
        author: 'sebastian-zakrzewski' as const,
        category: 'ai' as const,
        format: 'explainer' as const,
        tags: [],
        publishedAt: '2026-12-02',
        cover: { file: 'b.webp', alt: 'B' },
        sources: [],
        file: 'index.mdx',
      },
    ]
    const xml = renderSitemapXml(posts, 'https://example.test')
    expect(countArticleSlugsInSitemapXml(xml)).toBe(2)
    expect(xml).toContain('https://example.test/artykuly/alfa')
  })
})
