import { describe, expect, it } from 'vitest'
import { postHref } from '../src/features/content/post-href.ts'
import { readingMinutes } from '../src/features/content/reading-time.ts'
import type { ValidatedPublishedPost } from '../src/features/content/post-schema.ts'
import { sortPublicPosts } from '../src/features/content/sort-public-posts.ts'
import { toCard } from '../src/features/content/to-card.ts'

function publishedPost(
  slug: string,
  publishedAt: string,
  overrides: Partial<ValidatedPublishedPost> = {},
): ValidatedPublishedPost {
  return {
    status: 'published',
    slug,
    title: `Tytuł ${slug}`,
    lead: `Lead ${slug}`,
    author: 'sebastian-zakrzewski',
    category: 'ai',
    format: 'explainer',
    tags: [],
    publishedAt,
    cover: { file: 'okladka.webp', alt: 'Okładka testowa.' },
    sources: [],
    file: `${slug}/index.mdx`,
    ...overrides,
  }
}

describe('US03 · sortPublicPosts', () => {
  it('AC03-B: ten sam dzień sortuje slugi rosnąco', () => {
    const ordered = sortPublicPosts([
      publishedPost('wpis-b', '2026-06-01'),
      publishedPost('wpis-a', '2026-06-01'),
    ])
    expect(ordered.map((post) => post.slug)).toEqual(['wpis-a', 'wpis-b'])
  })

  it('AC03-B: czasy lektury 1 i 2 minuty dla 200 i 201 słów', () => {
    expect(readingMinutes(200)).toBe(1)
    expect(readingMinutes(201)).toBe(2)
    const cards = [200, 201].map((words, index) => {
      const slug = index === 0 ? 'wpis-a' : 'wpis-b'
      return toCard(publishedPost(slug, '2026-06-01'), readingMinutes(words))
    })
    expect(cards.map((card) => card.minutes)).toEqual([1, 2])
    expect(cards.every((card) => card.href === postHref(card.slug))).toBe(true)
  })
})
