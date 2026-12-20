import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { performance } from 'node:perf_hooks'
import { buildContentArtifacts } from '../../src/features/content/build-catalog.ts'
import { populateScaleCatalog } from '../../src/features/perf/generate-scale-catalog.ts'
import {
  countArticleSlugsInSitemapXml,
  renderSitemapXml,
} from '../../src/features/perf/render-sitemap-xml.ts'
import { measureSpotlightPipeline } from '../../src/features/perf/measure-spotlight-pipeline.ts'
import { postHref } from '../../src/features/content/post-href.ts'

const TODAY = process.env.CONTENT_TODAY ?? '2026-12-20'
const COVER = join(process.cwd(), 'tests/fixtures/t05-posts/publikacja-alfa/okladka.webp')
const T05 = join(process.cwd(), 'tests/fixtures/t05-posts')
const OUT =
  process.env.US25_SCALE_RESULTS_JSON ??
  join(process.cwd(), 'docs/evidence/us25-scale-benchmark.json')
const SIZES = [3, 50, 500]
const SITE_URL = 'https://zakrzewski.ai'

function queryForSize(size) {
  return size === 3 ? 'publikacja' : 'US25'
}

function fetchIndexOverHttp(indexPath, publicPath) {
  const body = readFileSync(indexPath)
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      if (req.url?.split('?')[0] === publicPath) {
        res.setHeader('content-type', 'application/json')
        res.end(body)
        return
      }
      res.statusCode = 404
      res.end()
    })
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      const url = `http://127.0.0.1:${port}${publicPath}`
      fetch(url)
        .then((response) => response.text())
        .then((text) => {
          server.close()
          resolve(text)
        })
        .catch((error) => {
          server.close()
          reject(error)
        })
    })
    server.on('error', reject)
  })
}

const rows = []

async function runScaleBenchmarks() {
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
      const catalogOrder = built.publicPosts.map((post) => post.slug)

      const sitemapXml = renderSitemapXml(built.publicPosts, SITE_URL)
      const sitemapArticleSlugCount = countArticleSlugsInSitemapXml(sitemapXml)

      const spotlightTiming = await measureSpotlightPipeline(
        () => fetchIndexOverHttp(indexPath, built.searchIndexPath),
        queryForSize(size),
        catalogOrder,
      )

      const slugsConsistent =
        catalogSlugs.size === indexSlugs.size &&
        catalogSlugs.size === sitemapArticleSlugCount &&
        catalogSlugs.size === expectedSlugs.length &&
        [...catalogSlugs].every((slug) => indexSlugs.has(slug))

      rows.push({
        publicPostCount: size,
        uniquePublicSlugs: catalogSlugs.size,
        indexSlugCount: indexSlugs.size,
        sitemapArticleSlugCount,
        slugsConsistent,
        sampleHref: postHref([...catalogSlugs][0] ?? 'brak'),
        contentBuildMs: Math.round(contentBuildMs),
        searchIndexSizeKiB: Number((indexSizeBytes / 1024).toFixed(2)),
        spotlightFetchMs: spotlightTiming.fetchMs,
        spotlightParseMs: spotlightTiming.parseMs,
        spotlightQueryToHitsMs: spotlightTiming.queryToHitsMs,
        spotlightTimeToResultsMs: spotlightTiming.totalMs,
        searchHitCount: spotlightTiming.hitCount,
        searchIndexHash: built.searchIndexHash,
        searchIndexPublicPath: built.searchIndexPath,
      })
    } finally {
      rmSync(work, { recursive: true, force: true })
    }
  }
}

await runScaleBenchmarks()

writeFileSync(
  OUT,
  `${JSON.stringify({ generatedAt: new Date().toISOString(), rows }, null, 2)}\n`,
  'utf8',
)
console.log(`Zapisano tabelę skali (izolowany katalog): ${OUT}`)
