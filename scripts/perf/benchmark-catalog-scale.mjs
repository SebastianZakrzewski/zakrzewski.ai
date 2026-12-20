import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { performance } from 'node:perf_hooks'
import { buildContentArtifacts } from '../../src/features/content/build-catalog.ts'
import { populateScaleCatalog } from '../../src/features/perf/generate-scale-catalog.ts'
import { searchIndexRecords } from '../../src/features/search/query-search-index.ts'
import { postHref } from '../../src/features/content/post-href.ts'

const TODAY = process.env.CONTENT_TODAY ?? '2026-12-20'
const COVER = join(process.cwd(), 'tests/fixtures/t05-posts/publikacja-alfa/okladka.webp')
const T05 = join(process.cwd(), 'tests/fixtures/t05-posts')
const OUT =
  process.env.US25_SCALE_RESULTS_JSON ??
  join(process.cwd(), 'docs/evidence/us25-scale-benchmark.json')
const SIZES = [3, 50, 500]
function queryForSize(size) {
  return size === 3 ? 'publikacja' : 'US25'
}

function sitemapArticleSlugCount(publicPosts) {
  return new Set(publicPosts.map((post) => post.slug)).size
}

const rows = []

for (const size of SIZES) {
  const work = mkdtempSync(join(tmpdir(), `us25-scale-${size}-`))
  const postsDir = join(work, 'posts')
  const generatedDir = join(work, 'generated')
  const publicAssetsDir = join(work, 'public/posts')
  const publicSearchDir = join(work, 'public/search')

  try {
    const expectedSlugs = populateScaleCatalog(postsDir, size, {
      coverSource: COVER,
      t05PublicFixtureDir: size === 3 ? T05 : undefined,
      uniqueToken: `tok-${size}`,
    })

    const contentStarted = performance.now()
    const built = buildContentArtifacts({
      cwd: work,
      postsDir,
      generatedDir,
      publicAssetsDir,
      publicSearchDir,
      today: TODAY,
    })
    const contentBuildMs = performance.now() - contentStarted

    const indexPath = join(publicSearchDir, `index.${built.searchIndexHash}.json`)
    const indexSizeBytes = statSync(indexPath).size
    const indexPayload = JSON.parse(readFileSync(indexPath, 'utf8'))
    const indexSlugs = new Set(indexPayload.records.map((record) => record.slug))
    const catalogSlugs = new Set(built.publicPosts.map((post) => post.slug))
    const sitemapSlugs = sitemapArticleSlugCount(built.publicPosts)

    const catalogOrder = built.publicPosts.map((post) => post.slug)
    const searchStarted = performance.now()
    const hits = searchIndexRecords(indexPayload.records, queryForSize(size), catalogOrder)
    const searchLatencyMs = performance.now() - searchStarted

    const slugsConsistent =
      catalogSlugs.size === indexSlugs.size &&
      catalogSlugs.size === sitemapSlugs &&
      catalogSlugs.size === expectedSlugs.length &&
      [...catalogSlugs].every((slug) => indexSlugs.has(slug))

    rows.push({
      publicPostCount: size,
      uniquePublicSlugs: catalogSlugs.size,
      indexSlugCount: indexSlugs.size,
      sitemapArticleSlugCount: sitemapSlugs,
      slugsConsistent,
      sampleHref: postHref([...catalogSlugs][0] ?? 'brak'),
      contentBuildMs: Math.round(contentBuildMs),
      searchIndexSizeKiB: Number((indexSizeBytes / 1024).toFixed(2)),
      searchQueryLatencyMs: Number(searchLatencyMs.toFixed(3)),
      searchHitCount: hits.length,
      searchIndexHash: built.searchIndexHash,
    })
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

writeFileSync(
  OUT,
  `${JSON.stringify({ generatedAt: new Date().toISOString(), rows }, null, 2)}\n`,
  'utf8',
)
console.log(`Zapisano tabelę skali (izolowany katalog): ${OUT}`)
