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
import { buildLabSeriesView } from '../src/features/lab/build-lab-series-view.ts'

const TODAY = '2026-12-20'
const COVER_SOURCE = join(process.cwd(), 'tests/fixtures/t05-posts/publikacja-alfa/okladka.webp')
const US18_P = join(process.cwd(), 'tests/fixtures/us18-p-posts')
const US18_N = join(process.cwd(), 'tests/fixtures/us18-n-posts')
const US18_B = join(process.cwd(), 'tests/fixtures/us18-b-posts')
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
  const work = trackDir(mkdtempSync(join(tmpdir(), 'us18-')))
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
  return { result, minutes, work }
}

function writeSingleExperimentPlan(work: string) {
  const postsDir = join(work, 'posts')
  const slug = 'granica-jeden-plan'
  const dir = join(postsDir, slug)
  mkdirSync(dir, { recursive: true })
  copyFileSync(COVER_SOURCE, join(dir, 'okladka.webp'))
  writeFileSync(
    join(dir, 'index.mdx'),
    `export const post = {
  status: 'published',
  title: 'Granica jeden plan',
  lead: 'Lead planu brzegowego.',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'experiment',
  series: 'laboratory',
  publishedAt: '2026-12-20',
  cover: { file: 'okladka.webp', alt: 'Okładka planu brzegowego.' },
  experiment: { stage: 'plan', question: 'Czy widać link przy jednym planie?' },
}

## Treść

Jeden plan eksperymentu.
`,
    'utf8',
  )
}

describe('US18 · Lista serii (Laboratorium)', () => {
  it('AC18-P: wyróżnia najnowszy eksperyment, reszta materiałów bez duplikatów', () => {
    const { result, minutes } = buildFromFixtureRoot(US18_P)
    const view = buildLabSeriesView(result.publicPosts, minutes)

    expect(view.featured).not.toBeNull()
    expect(view.featured!.slug).toBe('eksperyment-najnowszy')
    expect(view.featured!.question).toBe('Czy najnowszy eksperyment pojawi się w wyróżnieniu?')
    expect(view.featured!.statusLabel).toBe('Plan eksperymentu')
    expect(view.featured!.linkLabel).toBe('Zobacz plan')
    expect(view.featured!.minutes).toBeGreaterThan(0)
    expect(view.featured!.href).toBe(postHref('eksperyment-najnowszy'))

    const slugs = view.more.map((card) => card.slug)
    expect(slugs).toEqual(['eksperyment-starszy', 'analiza-serii'])
    expect(slugs).not.toContain(view.featured!.slug)
    expect(new Set(slugs).size).toBe(slugs.length)

    const categories = new Set(
      result.publicPosts
        .filter((post) => post.series === 'laboratory')
        .map((post) => post.category),
    )
    expect(categories.size).toBeGreaterThan(1)
  })

  it('AC18-N: bez eksperymentów nie ma wyróżnienia, analizy pozostają na liście', () => {
    const { result, minutes } = buildFromFixtureRoot(US18_N)
    const view = buildLabSeriesView(result.publicPosts, minutes)

    expect(view.featured).toBeNull()
    expect(view.more.map((card) => card.slug)).toEqual(['analiza-pierwsza', 'analiza-druga'])
    for (const card of view.more) {
      expect(card.format).toBe('analysis')
      expect(card.experimentStage).toBeUndefined()
    }
  })

  it('AC18-B: jeden plan daje wyróżnienie i pustą sekcję Więcej', () => {
    const { result, minutes } = buildFromFixtureRoot(US18_B)
    const view = buildLabSeriesView(result.publicPosts, minutes)

    expect(view.featured?.slug).toBe('jedyny-plan-eksperymentu')
    expect(view.featured?.href).toBe(postHref('jedyny-plan-eksperymentu'))
    expect(view.more).toHaveLength(0)
  })

  it('AC18-B: wybiera najnowszy eksperyment, gdy w serii jest kilka formatów', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us18-order-')))
    const postsDir = join(work, 'posts')
    mkdirSync(postsDir, { recursive: true })
    writeSingleExperimentPlan(work)
    cpSync(US18_N, postsDir, { recursive: true })

    const result = buildContentArtifacts({
      cwd: work,
      postsDir,
      generatedDir: join(work, 'generated'),
      publicAssetsDir: join(work, 'public/posts'),
      publicSearchDir: join(work, 'public/search'),
      today: TODAY,
    })
    const minutes = readGeneratedMinutes(work)

    const view = buildLabSeriesView(result.publicPosts, minutes)
    expect(view.featured?.slug).toBe('granica-jeden-plan')
    expect(view.more.some((card) => card.slug === 'granica-jeden-plan')).toBe(false)
  })
})
