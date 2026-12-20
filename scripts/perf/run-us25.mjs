import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { preparePerfPostsDir } from './prepare-perf-posts.mjs'
import { restoreContentArtifacts, snapshotContentArtifacts } from './snapshot-generated.mjs'

const root = process.cwd()
const evidenceDir = join(root, 'docs/evidence')
mkdirSync(evidenceDir, { recursive: true })

const coldResults = join(evidenceDir, 'us25-cold-loads.json')
const scaleResults = join(evidenceDir, 'us25-scale-benchmark.json')

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

const tempPosts = preparePerfPostsDir()
const snapshot = snapshotContentArtifacts()

try {
  run('node', ['scripts/build-content.mjs'], {
    CONTENT_POSTS_DIR: tempPosts,
    CONTENT_TODAY: process.env.CONTENT_TODAY ?? '2026-12-20',
  })

  run('npx', ['next', 'build', '--webpack'], {
    CONTENT_POSTS_DIR: tempPosts,
    CONTENT_TODAY: process.env.CONTENT_TODAY ?? '2026-12-20',
    NEXT_TELEMETRY_DISABLED: '1',
  })

  run('npx', ['playwright', 'test', '-c', 'playwright.perf.config.ts'], {
    CONTENT_POSTS_DIR: tempPosts,
    US25_PERF_RESULTS_JSON: coldResults,
    US25_ARTICLE_SLUG: 'publikacja-alfa',
  })

  run('node', ['scripts/perf/benchmark-catalog-scale.mjs'], {
    US25_SCALE_RESULTS_JSON: scaleResults,
  })

  const reportArgs = ['scripts/perf/write-us25-report.mjs']
  if (process.env.US25_UPDATE_BASELINE === '1') {
    reportArgs.push('--update-baseline')
  }
  run('node', reportArgs, {
    US25_PERF_RESULTS_JSON: coldResults,
    US25_SCALE_RESULTS_JSON: scaleResults,
  })

} finally {
  restoreContentArtifacts(snapshot)
  run('node', ['scripts/build-content.mjs'])
  run('git', ['checkout', '--', 'src/features/content/generated/'])
}
run('node', ['scripts/perf/verify-generated-clean.mjs'])
