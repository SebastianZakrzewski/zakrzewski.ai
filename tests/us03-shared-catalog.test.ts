import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import { buildContentArtifacts } from '../src/features/content/build-catalog.ts'
import { postHref } from '../src/features/content/post-href.ts'
import { toCard } from '../src/features/content/to-card.ts'
import { sortPublicPosts } from '../src/features/content/sort-public-posts.ts'

const TODAY = '2026-12-20'
const COVER_SOURCE = join(process.cwd(), 'tests/fixtures/t05-posts/publikacja-alfa/okladka.webp')
const T05_FIXTURES = join(process.cwd(), 'tests/fixtures/t05-posts')
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  tempDirs.length = 0
})

function trackDir(dir: string): string {
  tempDirs.push(dir)
  return dir
}

function words(count: number): string {
  return Array.from({ length: count }, (_, index) => `slowo${index}`).join(' ')
}

function writePublishedPost(
  postsDir: string,
  slug: string,
  options: {
    title: string
    publishedAt: string
    bodyWordCount: number
  },
): void {
  const dir = join(postsDir, slug)
  mkdirSync(dir, { recursive: true })
  copyFileSync(COVER_SOURCE, join(dir, 'okladka.webp'))
  writeFileSync(
    join(dir, 'index.mdx'),
    `export const post = {
  status: 'published',
  title: ${JSON.stringify(options.title)},
  lead: 'Lead testowy.',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'explainer',
  publishedAt: '${options.publishedAt}',
  cover: { file: 'okladka.webp', alt: 'Okładka testowa US03.' },
}

${words(options.bodyWordCount)}
`,
    'utf8',
  )
}

function buildIn(work: string, postsDir: string) {
  return buildContentArtifacts({
    cwd: work,
    postsDir,
    generatedDir: join(work, 'generated'),
    publicAssetsDir: join(work, 'public/posts'),
    publicSearchDir: join(work, 'public/search'),
    today: TODAY,
  })
}

function readSearchRecords(work: string, hash: string) {
  const payload = JSON.parse(
    readFileSync(join(work, 'public/search', `index.${hash}.json`), 'utf8'),
  ) as {
    records: Array<{ slug: string; title: string; minutes: number }>
  }
  return payload.records
}

function readGeneratedMinutes(work: string): Record<string, number> {
  const source = readFileSync(join(work, 'generated/content-build.ts'), 'utf8')
  const match = source.match(/export const readingMinutesBySlug = ([\s\S]*?) as Record/)
  expect(match).not.toBeNull()
  return JSON.parse(match![1]!) as Record<string, number>
}

describe('US03 · Wspólny katalog', () => {
  it('AC03-P: najnowszy pierwszy; karta, indeks i artykuł mają ten sam adres i czas', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us03-p-')))
    const postsDir = join(work, 'posts')
    mkdirSync(postsDir, { recursive: true })
    for (const name of [
      'publikacja-alfa',
      'publikacja-beta',
      'publikacja-gamma',
      'testowy-szkic',
    ]) {
      cpSync(join(T05_FIXTURES, name), join(postsDir, name), { recursive: true })
    }
    const result = buildIn(work, postsDir)
    const ordered = result.publicPosts.map((post) => post.slug)
    expect(ordered).toEqual(['publikacja-gamma', 'publikacja-beta', 'publikacja-alfa'])
    expect(sortPublicPosts(result.publicPosts).map((post) => post.slug)).toEqual(ordered)

    const minutesBySlug = readGeneratedMinutes(work)
    const cards = result.publicPosts.map((post) => toCard(post, minutesBySlug[post.slug]!))
    const indexRecords = readSearchRecords(work, result.searchIndexHash)

    const first = cards[0]!
    const indexFirst = indexRecords.find((record) => record.slug === first.slug)!
    expect(first.href).toBe(postHref(first.slug))
    expect(indexFirst.minutes).toBe(first.minutes)
    expect(cards.every((card) => card.href === postHref(card.slug))).toBe(true)
    for (const card of cards) {
      const record = indexRecords.find((entry) => entry.slug === card.slug)!
      expect(record.minutes).toBe(card.minutes)
      expect(postHref(card.slug)).toBe(card.href)
    }
  })

  it('AC03-N: zmiana samego tytułu zachowuje URL i usuwa stary tytuł z indeksu', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us03-n-')))
    const postsDir = join(work, 'posts')
    const slug = 'stabilny-adres'
    const oldTitle = 'Pierwotny tytuł katalogu'
    const newTitle = 'Zaktualizowany tytuł bez zmiany sluga'
    writePublishedPost(postsDir, slug, {
      title: oldTitle,
      publishedAt: '2026-12-10',
      bodyWordCount: 12,
    })

    const before = buildIn(work, postsDir)
    const stableHref = postHref(slug)
    expect(stableHref).toBe('/artykuly/stabilny-adres')

    writePublishedPost(postsDir, slug, {
      title: newTitle,
      publishedAt: '2026-12-10',
      bodyWordCount: 12,
    })
    const after = buildIn(work, postsDir)
    const indexRecords = readSearchRecords(work, after.searchIndexHash)
    const titles = indexRecords.map((record) => record.title)

    expect(after.publicPosts).toHaveLength(1)
    expect(after.publicPosts[0]?.slug).toBe(slug)
    expect(after.publicPosts[0]?.title).toBe(newTitle)
    expect(postHref(slug)).toBe(stableHref)
    expect(titles).not.toContain(oldTitle)
    expect(titles).toContain(newTitle)
    expect(before.searchIndexHash).not.toBe(after.searchIndexHash)
  })

  it('AC03-B: wpisy z jednego dnia — rosnące slugi i czasy 1 oraz 2 minuty', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us03-b-')))
    const postsDir = join(work, 'posts')
    writePublishedPost(postsDir, 'wpis-b', {
      title: 'Wpis B',
      publishedAt: '2026-08-15',
      bodyWordCount: 201,
    })
    writePublishedPost(postsDir, 'wpis-a', {
      title: 'Wpis A',
      publishedAt: '2026-08-15',
      bodyWordCount: 200,
    })

    const result = buildIn(work, postsDir)
    expect(result.publicPosts.map((post) => post.slug)).toEqual(['wpis-a', 'wpis-b'])

    const minutesBySlug = readGeneratedMinutes(work)
    expect(minutesBySlug['wpis-a']).toBe(1)
    expect(minutesBySlug['wpis-b']).toBe(2)

    const indexRecords = readSearchRecords(work, result.searchIndexHash)
    expect(indexRecords.map((record) => [record.slug, record.minutes])).toEqual([
      ['wpis-a', 1],
      ['wpis-b', 2],
    ])
  })
})
