import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import {
  articleTitleFromPosts,
  buildReleaseArtifacts,
  releaseFingerprintsMatch,
  restoreReleaseArtifactTree,
  writeJsonReport,
} from './release-snapshot.mjs'
import { probeReleaseSurfaces } from './http-probe.mjs'
import {
  createIsolatedWorkspace,
  runNpmScript,
  seedPostsFromFixtures,
  startNextServer,
} from './isolated-workspace.mjs'

const T05_FIXTURE = 'tests/fixtures/t05-posts'
const ARTICLE_SLUG = 'publikacja-alfa'
const RELEASE_A = 'release-a'
const RELEASE_B = 'release-b'

function gitSha() {
  const result = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim() : 'unknown'
}

/**
 * @param {string} postsDir
 */
function applyReleaseBRootCause(postsDir) {
  const mdxPath = join(postsDir, ARTICLE_SLUG, 'index.mdx')
  const source = readFileSync(mdxPath, 'utf8')
  const damaged = source.replace(
    'Pierwsza publikacja wyjatekxspotlight8731',
    'USZKODZONE-WYDANIE-B-8731',
  )
  writeFileSync(mdxPath, damaged, 'utf8')
  return {
    file: join('content', 'posts', ARTICLE_SLUG, 'index.mdx'),
    summary: 'Zmieniono tytuł publikacji-alfa w wydaniu B (symulacja wadliwego deployu).',
  }
}

/**
 * @param {{
 *   repoRoot?: string,
 *   workParent?: string,
 *   includeHttpProbe?: boolean,
 *   port?: number,
 * }} [options]
 */
export async function runUs29N24RollbackDrill(options = {}) {
  const repoRoot = options.repoRoot ?? process.cwd()
  const drillStarted = performance.now()
  const tempBase = options.workParent ?? mkdtempSync(join(tmpdir(), 'us29-n24-'))
  const contentRoot = join(tempBase, 'content-sim')
  mkdirSync(contentRoot, { recursive: true })

  const postsA = join(contentRoot, 'posts-a')
  const postsB = join(contentRoot, 'posts-b')
  cpSync(join(repoRoot, T05_FIXTURE), postsA, { recursive: true })
  cpSync(join(repoRoot, T05_FIXTURE), postsB, { recursive: true })
  const rootCause = applyReleaseBRootCause(postsB)

  const sha = gitSha()
  const buildAStarted = performance.now()
  const snapshotA = buildReleaseArtifacts(contentRoot, postsA, {
    releaseId: RELEASE_A,
    gitSha: sha,
  })
  const buildAMs = performance.now() - buildAStarted

  const buildBStarted = performance.now()
  const snapshotB = buildReleaseArtifacts(contentRoot, postsB, {
    releaseId: RELEASE_B,
    gitSha: sha,
  })
  const buildBMs = performance.now() - buildBStarted

  const bDiffersFromA = !releaseFingerprintsMatch(snapshotA, snapshotB)

  const rollbackStarted = performance.now()
  restoreReleaseArtifactTree(contentRoot, snapshotA)
  const activeAfterRollback = buildReleaseArtifacts(contentRoot, postsA, {
    releaseId: 'active-after-rollback',
    gitSha: sha,
  })
  const rollbackMs = performance.now() - rollbackStarted
  const matchesA = releaseFingerprintsMatch(snapshotA, activeAfterRollback)

  const articleTitleA = articleTitleFromPosts(postsA, ARTICLE_SLUG)
  /** @type {Record<string, unknown>} */
  const report = {
    kind: 'us29-n24-rollback',
    requirement: 'N24',
    acceptance: 'AC29-P',
    gitSha: sha,
    releases: {
      A: {
        id: RELEASE_A,
        searchIndexHash: snapshotA.searchIndexHash,
        indexBodySha256: snapshotA.indexBodySha256,
        buildDurationMs: Math.round(buildAMs),
      },
      B: {
        id: RELEASE_B,
        searchIndexHash: snapshotB.searchIndexHash,
        indexBodySha256: snapshotB.indexBodySha256,
        buildDurationMs: Math.round(buildBMs),
        rootCause,
      },
    },
    rollback: {
      durationMs: Math.round(rollbackMs),
      fingerprintsMatchReleaseA: matchesA,
      bWasDifferentBeforeRollback: bDiffersFromA,
    },
    redeployGate: {
      gitRootCauseFixRequired: true,
      affectedPath: rootCause.file,
      description: rootCause.summary,
    },
    articleProbe: {
      slug: ARTICLE_SLUG,
      titleFragment: articleTitleA,
    },
    httpProbe: null,
    ok: bDiffersFromA && matchesA,
    totalDurationMs: Math.round(performance.now() - drillStarted),
  }

  if (options.includeHttpProbe) {
    const { workDir } = createIsolatedWorkspace(repoRoot, join(tempBase, 'http'))
    seedPostsFromFixtures(workDir, T05_FIXTURE)
    runNpmScript(workDir, ['ci'])
    runNpmScript(workDir, ['run', 'build'], {
      CONTENT_POSTS_DIR: 'content/posts',
      CONTENT_TODAY: '2026-12-20',
    })
    const port = options.port ?? 0
    const chosenPort = port > 0 ? port : 3299 + Math.floor(Math.random() * 100)
    const server = await startNextServer(workDir, chosenPort, {
      CONTENT_POSTS_DIR: 'content/posts',
      CONTENT_TODAY: '2026-12-20',
    })
    try {
      const probeA = await probeReleaseSurfaces({
        baseUrl: server.url,
        articlePath: `/artykuly/${ARTICLE_SLUG}`,
        articleTitleFragment: articleTitleA,
      })
      report.httpProbe = probeA
      report.ok = Boolean(report.ok && probeA.ok)
    } finally {
      await server.close()
    }
  }

  if (!options.keepWork) {
    rmSync(tempBase, { recursive: true, force: true })
  } else {
    report.workDir = tempBase
  }

  return report
}

/**
 * @param {string} outPath
 * @param {Awaited<ReturnType<typeof runUs29N24RollbackDrill>>} report
 */
export function writeN24DrillReport(outPath, report) {
  writeJsonReport(outPath, report)
}
