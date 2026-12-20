import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadContentCatalog } from '../src/features/content/catalog.ts'
import { buildSearchIndexRecords } from '../src/features/content/search-index.ts'
import { extractMdxBody } from '../src/features/content/extract-mdx-body.ts'
import { countPlainWords } from '../src/features/content/count-plain-words.ts'
import { readingMinutes } from '../src/features/content/reading-time.ts'
import { PREMIERE_POST_SLUGS } from '../src/features/content/premiere-config.ts'
import { searchIndexRecords } from '../src/features/search/query-search-index.ts'

const TODAY = '2026-12-20'
const PREMIERE_HUMOR_SLUG = 'czy-maszyna-wie-co-mowi'
const PREMIERE_TITLE = 'Czy maszyna wie, co mówi?'

describe('US32 · T03 — zapytanie „mowi” na materiałach premierowych', () => {
  it('indeks z content/posts zwraca artykuł „Czy maszyna wie, co mówi?” dla „mowi”', () => {
    const postsDir = join(process.cwd(), 'content/posts')
    const catalog = loadContentCatalog({ postsDir, today: TODAY })
    expect(catalog.publicPosts.map((post) => post.slug).sort()).toEqual(
      [...PREMIERE_POST_SLUGS].sort(),
    )

    const bodyTextBySlug = new Map<string, string>()
    const minutesBySlug = new Map<string, number>()
    for (const post of catalog.publicPosts) {
      const source = readFileSync(join(postsDir, post.slug, 'index.mdx'), 'utf8')
      const body = extractMdxBody(source)
      bodyTextBySlug.set(post.slug, body)
      minutesBySlug.set(post.slug, readingMinutes(countPlainWords(body)))
    }

    const records = buildSearchIndexRecords(catalog.publicPosts, bodyTextBySlug, minutesBySlug)
    const catalogOrder = catalog.publicPosts.map((post) => post.slug)
    const hits = searchIndexRecords(records, 'mowi', catalogOrder)

    expect(hits.length).toBeGreaterThan(0)
    const top = hits[0]
    expect(top?.slug).toBe(PREMIERE_HUMOR_SLUG)
    expect(top?.title).toBe(PREMIERE_TITLE)
  })
})
