import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import { buildContentArtifacts } from '../src/features/content/build-catalog.ts'
import type { SearchIndexRecord } from '../src/features/content/search-index.ts'
import { DRAFT_MARKER } from '../src/features/content/synthetic-markers.ts'
import { normalizeSearchText } from '../src/features/search/normalize-search-text.ts'
import {
  SEARCH_RANK_TAGS,
  SEARCH_RANK_TEXT,
  SEARCH_RANK_TITLE,
  searchIndexRecords,
} from '../src/features/search/query-search-index.ts'
import { resetSearchIndexClientCache } from '../src/features/search/fetch-search-index.ts'

const TODAY = '2026-12-20'
const FIXTURES = join(process.cwd(), 'tests/fixtures/t05-posts')
const COVER = join(FIXTURES, 'publikacja-alfa/okladka.webp')
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  tempDirs.length = 0
  resetSearchIndexClientCache()
})

function trackDir(dir: string): string {
  tempDirs.push(dir)
  return dir
}

function syntheticRecord(
  slug: string,
  partial: Pick<SearchIndexRecord, 'title' | 'tags' | 'text'>,
): SearchIndexRecord {
  return {
    slug,
    title: partial.title,
    tags: partial.tags,
    text: partial.text,
    label: 'explainer',
    minutes: 1,
  }
}

const ac21Posts: SearchIndexRecord[] = [
  syntheticRecord('tytul-mowi', {
    title: 'Artykuł który mówi w tytule',
    tags: ['ai'],
    text: 'Treść bez słowa.',
  }),
  syntheticRecord('tag-mowi', {
    title: 'Bez słowa w tytule',
    tags: ['mówi-tag'],
    text: 'Treść bez słowa.',
  }),
  syntheticRecord('tresc-mowi', {
    title: 'Bez słowa w tytule',
    tags: ['ai'],
    text: 'Akapit który mówi o temacie w treści.',
  }),
]

const catalogOrder = ['tytul-mowi', 'tag-mowi', 'tresc-mowi']

describe('US21 · Lokalny indeks', () => {
  it('AC21-P: normalizuje spacje i wielkość liter, rankinguje tytuł > tag > treść', () => {
    expect(normalizeSearchText(' MOWI ')).toBe('mowi')
    const hits = searchIndexRecords(ac21Posts, ' MOWI ', catalogOrder)
    expect(hits.map((hit) => hit.slug)).toEqual(catalogOrder)
    expect(hits[0]!.rank).toBe(SEARCH_RANK_TITLE)
    expect(hits[1]!.rank).toBe(SEARCH_RANK_TAGS)
    expect(hits[2]!.rank).toBe(SEARCH_RANK_TEXT)
  })

  it('AC21-P: łódź i lodz zwracają te same slugi', () => {
    const lodzRecords: SearchIndexRecord[] = [
      syntheticRecord('tytul-lodz', {
        title: 'Wycieczka do Łodzi',
        tags: [],
        text: 'Opis',
      }),
      syntheticRecord('tag-lodz', {
        title: 'Inny',
        tags: ['łódź-nad-wartą'],
        text: 'Opis',
      }),
      syntheticRecord('tresc-lodz', {
        title: 'Inny',
        tags: [],
        text: 'Tekst o mieście łódź.',
      }),
    ]
    const order = ['tytul-lodz', 'tag-lodz', 'tresc-lodz']
    const fromDiacritic = searchIndexRecords(lodzRecords, 'łódź', order).map((hit) => hit.slug)
    const fromAscii = searchIndexRecords(lodzRecords, 'lodz', order).map((hit) => hit.slug)
    expect(fromDiacritic).toEqual(fromAscii)
    expect(fromDiacritic).toEqual(order)
  })

  it('AC21-P: deduplikuje po slugu gdy fraza pasuje w kilku polach', () => {
    const triple = syntheticRecord('triple', {
      title: 'mówi tutaj',
      tags: ['mówi-tag'],
      text: 'treść mówi dalej',
    })
    const hits = searchIndexRecords([triple], 'mowi', ['triple'])
    expect(hits).toHaveLength(1)
    expect(hits[0]!.slug).toBe('triple')
    expect(hits[0]!.rank).toBe(SEARCH_RANK_TITLE)
  })

  it('AC21-N: szkic z unikalną frazą nie trafia do artefaktu indeksu ani wyników', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us21-draft-')))
    const postsDir = join(work, 'posts')
    mkdirSync(postsDir, { recursive: true })
    for (const name of [
      'publikacja-alfa',
      'publikacja-beta',
      'publikacja-gamma',
      'testowy-szkic',
    ]) {
      cpSync(join(FIXTURES, name), join(postsDir, name), { recursive: true })
    }
    const draftOnlyPhrase = 'fraza-wylacznie-szkic-ac21-unique'
    writeFileSync(
      join(postsDir, 'testowy-szkic/index.mdx'),
      `export const post = {
  title: 'Testowy szkic',
  cover: { file: 'szkic-wylacznie.webp', alt: 'Szkic.' },
}

## Treść

${DRAFT_MARKER}
${draftOnlyPhrase}
`,
    )

    const result = buildContentArtifacts({
      cwd: work,
      postsDir,
      generatedDir: join(work, 'generated'),
      publicAssetsDir: join(work, 'public/posts'),
      publicSearchDir: join(work, 'public/search'),
      today: TODAY,
    })
    const indexText = readFileSync(
      join(work, 'public/search', `index.${result.searchIndexHash}.json`),
      'utf8',
    )
    expect(indexText).not.toContain(draftOnlyPhrase)
    expect(indexText).not.toContain('testowy-szkic')

    const payload = JSON.parse(indexText) as { records: SearchIndexRecord[] }
    const hits = searchIndexRecords(
      payload.records,
      draftOnlyPhrase,
      result.publicPosts.map((p) => p.slug),
    )
    expect(hits).toHaveLength(0)
  })

  it('AC21-N: wycofanie publikacji usuwa wpis z kolejnego indeksu', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us21-unpublish-')))
    const postsDir = join(work, 'posts')
    mkdirSync(postsDir, { recursive: true })
    cpSync(join(FIXTURES, 'publikacja-alfa'), join(postsDir, 'publikacja-alfa'), {
      recursive: true,
    })
    const slug = 'wpis-tymczasowy'
    const phrase = 'fraza-tymczasowa-ac21-unpublish'
    mkdirSync(join(postsDir, slug), { recursive: true })
    cpSync(COVER, join(postsDir, slug, 'okladka.webp'))
    writeFileSync(
      join(postsDir, slug, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: 'Tymczasowy',
  lead: 'Lead',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'explainer',
  publishedAt: '2026-12-19',
  cover: { file: 'okladka.webp', alt: 'Okładka.' },
}

## Treść

${phrase}
`,
    )

    const opts = {
      cwd: work,
      postsDir,
      generatedDir: join(work, 'generated'),
      publicAssetsDir: join(work, 'public/posts'),
      publicSearchDir: join(work, 'public/search'),
      today: TODAY,
    }
    const first = buildContentArtifacts(opts)
    const firstIndex = JSON.parse(
      readFileSync(join(work, 'public/search', `index.${first.searchIndexHash}.json`), 'utf8'),
    ) as { records: SearchIndexRecord[] }
    expect(
      searchIndexRecords(
        firstIndex.records,
        phrase,
        first.publicPosts.map((p) => p.slug),
      ).length,
    ).toBe(1)

    rmSync(join(postsDir, slug), { recursive: true, force: true })
    const second = buildContentArtifacts(opts)
    const secondIndex = JSON.parse(
      readFileSync(join(work, 'public/search', `index.${second.searchIndexHash}.json`), 'utf8'),
    ) as { records: SearchIndexRecord[] }
    expect(secondIndex.records.some((record) => record.slug === slug)).toBe(false)
    expect(
      searchIndexRecords(
        secondIndex.records,
        phrase,
        second.publicPosts.map((p) => p.slug),
      ).length,
    ).toBe(0)
  })
})
