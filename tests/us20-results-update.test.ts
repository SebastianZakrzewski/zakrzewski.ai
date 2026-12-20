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
import { ContentValidationError } from '../src/features/content/content-error.ts'
import { loadContentCatalog } from '../src/features/content/catalog.ts'
import { postHref } from '../src/features/content/post-href.ts'
import { buildLabSeriesView } from '../src/features/lab/build-lab-series-view.ts'
import {
  experimentLinkLabel,
  experimentStatusLabel,
} from '../src/features/lab/experiment-labels.ts'
import { buildRssFeed, rssPostGuid } from '../src/features/seo/rss-feed.ts'
import type { SearchIndexRecord } from '../src/features/content/search-index.ts'
import { searchIndexRecords } from '../src/features/search/query-search-index.ts'
import { toCard } from '../src/features/content/to-card.ts'

const TODAY = '2026-12-20'
const SLUG = 'eksperyment-kanalowy'
const US20_PLAN = join(process.cwd(), 'tests/fixtures/us20-plan-posts')
const US20_RESULTS = join(process.cwd(), 'tests/fixtures/us20-results-posts')
const COVER = join(process.cwd(), 'tests/fixtures/t05-posts/publikacja-alfa/okladka.webp')
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  tempDirs.length = 0
})

function trackDir(dir: string): string {
  tempDirs.push(dir)
  return dir
}

function readGeneratedMinutes(work: string): Record<string, number> {
  const source = readFileSync(join(work, 'generated/content-build.ts'), 'utf8')
  const match = source.match(/export const readingMinutesBySlug = ([\s\S]*?) as Record/)
  expect(match).not.toBeNull()
  return JSON.parse(match![1]!) as Record<string, number>
}

function buildFromFixtureRoot(fixtureRoot: string) {
  const work = trackDir(mkdtempSync(join(tmpdir(), 'us20-')))
  const postsDir = join(work, 'posts')
  mkdirSync(postsDir, { recursive: true })
  cpSync(fixtureRoot, postsDir, { recursive: true })
  const result = buildContentArtifacts({
    cwd: work,
    postsDir,
    generatedDir: join(work, 'generated'),
    publicAssetsDir: join(work, 'public/posts'),
    publicSearchDir: join(work, 'public/search'),
    today: TODAY,
  })
  const minutes = readGeneratedMinutes(work)
  const indexPath = join(work, 'public', result.searchIndexPath.replace(/^\//, ''))
  const indexPayload = JSON.parse(readFileSync(indexPath, 'utf8')) as { records: unknown[] }
  return { result, minutes, indexPayload, work }
}

function rssSlugCount(xml: string, slug: string): number {
  const href = postHref(slug)
  return (xml.match(new RegExp(href.replaceAll('/', '\\/'), 'g')) ?? []).length
}

function channelSnapshot(fixtureRoot: string) {
  const { result, minutes, indexPayload } = buildFromFixtureRoot(fixtureRoot)
  const post = result.publicPosts.find((entry) => entry.slug === SLUG)
  expect(post).toBeDefined()
  const card = toCard(post!, minutes[SLUG] ?? 1)
  const lab = buildLabSeriesView(result.publicPosts, minutes)
  const rss = buildRssFeed(result.publicPosts)
  const spotlight = searchIndexRecords(
    indexPayload.records as SearchIndexRecord[],
    'kanalowy',
    result.publicPosts.map((entry) => entry.slug),
  )
  const archiveMatches = result.publicPosts.filter((entry) => entry.slug === SLUG)

  return {
    slug: SLUG,
    href: postHref(SLUG),
    publishedAt: post!.publishedAt,
    updatedAt: post!.updatedAt,
    statusLabel: post!.experiment ? experimentStatusLabel(post!.experiment.stage) : undefined,
    linkLabel: post!.experiment ? experimentLinkLabel(post!.experiment.stage) : undefined,
    cardStatus: card.experimentStage ? experimentStatusLabel(card.experimentStage) : undefined,
    rssGuid: rssPostGuid(SLUG),
    rssItemCount: rssSlugCount(rss, SLUG),
    archiveCount: archiveMatches.length,
    labFeaturedCount:
      lab.featured?.slug === SLUG ? 1 : lab.more.filter((entry) => entry.slug === SLUG).length,
    labTotalCount:
      (lab.featured?.slug === SLUG ? 1 : 0) +
      lab.more.filter((entry) => entry.slug === SLUG).length,
    spotlightCount: spotlight.filter((entry) => entry.slug === SLUG).length,
  }
}

describe('US20 · Aktualizacja wyników', () => {
  it('AC20-B: po zmianie planu w wyniki adres, data publikacji i guid RSS pozostają stałe', () => {
    const plan = channelSnapshot(US20_PLAN)
    const results = channelSnapshot(US20_RESULTS)

    expect(plan.slug).toBe(results.slug)
    expect(plan.href).toBe(results.href)
    expect(plan.publishedAt).toBe('2026-12-10')
    expect(results.publishedAt).toBe(plan.publishedAt)
    expect(results.updatedAt).toBe('2026-12-18')
    expect(plan.rssGuid).toBe(results.rssGuid)

    expect(plan.archiveCount).toBe(1)
    expect(results.archiveCount).toBe(1)
    expect(plan.labTotalCount).toBe(1)
    expect(results.labTotalCount).toBe(1)
    expect(plan.rssItemCount).toBe(1)
    expect(results.rssItemCount).toBe(1)
    expect(plan.spotlightCount).toBe(1)
    expect(results.spotlightCount).toBe(1)

    expect(plan.statusLabel).toBe('Plan eksperymentu')
    expect(plan.linkLabel).toBe('Zobacz plan')
    expect(plan.cardStatus).toBe('Plan eksperymentu')

    expect(results.statusLabel).toBe('Wyniki eksperymentu')
    expect(results.linkLabel).toBe('Zobacz wyniki')
    expect(results.cardStatus).toBe('Wyniki eksperymentu')
  })

  it('AC20-N: etap results bez obserwacji zatrzymuje walidację z wskazaniem pola', () => {
    const postsDir = trackDir(mkdtempSync(join(tmpdir(), 'us20-invalid-')))
    const postDir = join(postsDir, SLUG)
    mkdirSync(postDir, { recursive: true })
    copyFileSync(COVER, join(postDir, 'okladka.webp'))
    writeFileSync(
      join(postDir, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: 'Eksperyment niekompletny',
  lead: 'Lead bez wyników.',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'experiment',
  series: 'laboratory',
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-18',
  cover: { file: 'okladka.webp', alt: 'Okładka.' },
  experiment: {
    stage: 'results',
    question: 'Czy walidator zatrzyma brak obserwacji?',
    resultsDate: '2026-12-17',
    modelVersion: 'syntetyczny',
    tools: ['notatnik'],
    prompt: 'Polecenie testowe.',
    trialCount: 2,
    limitations: 'Brak pełnej narracji.',
    conclusions: 'Nie publikować.',
  },
}

## Treść

<ExperimentComparison expected="x" observed="y" />
`,
      'utf8',
    )

    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu walidacji')
    } catch (error) {
      const text =
        error instanceof ContentValidationError
          ? error.message
          : error instanceof Error
            ? error.message
            : String(error)
      expect(text).toContain('eksperyment-kanalowy/index.mdx')
      expect(text).toMatch(/experiment\.observations|pole experiment/)
      expect(text).not.toContain('Polecenie testowe')
    }
  })

  it('AC20-N: etap results bez komponentu porównania zatrzymuje walidację', () => {
    const postsDir = trackDir(mkdtempSync(join(tmpdir(), 'us20-no-compare-')))
    const postDir = join(postsDir, 'brak-porownania')
    mkdirSync(postDir, { recursive: true })
    copyFileSync(COVER, join(postDir, 'okladka.webp'))
    writeFileSync(
      join(postDir, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: 'Bez porównania',
  lead: 'Lead.',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'experiment',
  series: 'laboratory',
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-18',
  cover: { file: 'okladka.webp', alt: 'Okładka.' },
  experiment: {
    stage: 'results',
    question: 'Pytanie?',
    resultsDate: '2026-12-17',
    modelVersion: 'syntetyczny',
    tools: ['notatnik'],
    prompt: 'Polecenie.',
    trialCount: 1,
    observations: 'Obserwacja.',
    limitations: 'Ograniczenie.',
    conclusions: 'Wniosek.',
  },
}

## Treść bez porównania
`,
      'utf8',
    )

    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text =
        error instanceof ContentValidationError ? error.message : (error as Error).message
      expect(text).toContain('brak-porownania/index.mdx')
      expect(text).toContain('experiment.observations')
      expect(text).toContain('ExperimentComparison')
    }
  })
})
