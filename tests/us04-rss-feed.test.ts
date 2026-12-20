import { describe, expect, it } from 'vitest'
import type { ValidatedPublishedPost } from '../src/features/content/post-schema.ts'
import { buildRssFeed, rssPostGuid } from '../src/features/seo/rss-feed.ts'

function decodeXmlText(value: string): string {
  return value
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function readTag(xml: string, tag: string, block?: string): string {
  const source = block ?? xml
  const match = source.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))
  if (!match?.[1]) throw new Error(`Brak <${tag}> w RSS`)
  return decodeXmlText(match[1].trim())
}

function readGuid(block: string): string {
  const match = block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)
  if (!match?.[1]) throw new Error('Brak <guid> w RSS')
  return decodeXmlText(match[1].trim())
}

function rssItems(xml: string): string[] {
  return xml.match(/<item>[\s\S]*?<\/item>/g) ?? []
}

function samplePost(
  overrides: Partial<ValidatedPublishedPost> & { slug: string },
): ValidatedPublishedPost {
  const { slug, title, lead, category, format, tags, publishedAt, cover, ...rest } = overrides
  return {
    status: 'published',
    slug,
    title: title ?? `Tytuł ${slug}`,
    lead: lead ?? 'Lead testowy.',
    author: 'sebastian-zakrzewski',
    category: category ?? 'ai',
    format: format ?? 'explainer',
    tags: tags ?? [],
    publishedAt: publishedAt ?? '2026-12-18',
    cover: cover ?? { file: 'okladka.webp', alt: 'Okładka.' },
    sources: [],
    file: `content/posts/${slug}/index.mdx`,
    ...rest,
  }
}

describe('US04 · RSS (AC04-P, AC04-B)', () => {
  it('AC04-P: trzy wpisy mają po jednym linku i dacie w kanale', () => {
    process.env.SITE_URL = 'https://zakrzewski.ai'
    const xml = buildRssFeed([
      samplePost({ slug: 'publikacja-alfa', publishedAt: '2026-12-18' }),
      samplePost({ slug: 'publikacja-beta', publishedAt: '2026-12-19' }),
      samplePost({ slug: 'publikacja-gamma', publishedAt: '2026-12-20' }),
    ])
    const items = rssItems(xml)
    expect(items).toHaveLength(3)
    const links = items.map((block) => readTag(xml, 'link', block))
    expect(new Set(links).size).toBe(3)
    for (const link of links) {
      expect(link).toMatch(/^https:\/\/zakrzewski\.ai\/artykuly\//)
    }
    expect(xml).toContain('<pubDate>')
  })

  it('AC04-B: parser odtwarza tytuł z & i cudzysłowami, guid pozostaje stały po zmianie tytułu', () => {
    process.env.SITE_URL = 'http://127.0.0.1:3199'
    const slug = 'cytat-specjalny'
    const titleBefore = 'AI & „przyszłość” w "biznesie"'
    const titleAfter = 'AI & „przyszłość” oraz nowy akapit w "biznesie"'

    const before = buildRssFeed([samplePost({ slug, title: titleBefore })])
    const after = buildRssFeed([samplePost({ slug, title: titleAfter })])

    const beforeItem = rssItems(before)[0]!
    const afterItem = rssItems(after)[0]!

    expect(readTag(before, 'title', beforeItem)).toBe(titleBefore)
    expect(readTag(after, 'title', afterItem)).toBe(titleAfter)
    expect(readGuid(beforeItem)).toBe(rssPostGuid(slug))
    expect(readGuid(afterItem)).toBe(rssPostGuid(slug))
    expect(readGuid(beforeItem)).toBe(readGuid(afterItem))
  })
})
