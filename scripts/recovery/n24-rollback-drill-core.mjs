import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import {
  articleTitleFromPosts,
  buildReleaseArtifacts,
  readRestoredFingerprint,
  releaseFingerprintsMatch,
  restoreReleaseArtifactTree,
  writeJsonReport,
} from './release-snapshot.mjs'
import { probeReleaseSurfaces } from './http-probe.mjs'
import { exerciseGitRedeployGate } from './redeploy-gate.mjs'
import {
  createIsolatedWorkspace,
  runNpmScript,
  seedPostsFromPath,
  reserveFreePort,
  startNextServer,
} from './isolated-workspace.mjs'

const T05_FIXTURE = 'tests/fixtures/t05-posts'
const ARTICLE_SLUG = 'publikacja-alfa'
const RELEASE_A = 'release-a'
const RELEASE_B = 'release-b'
const TITLE_B_MARKER = 'USZKODZONE-WYDANIE-B-8731'
const CONTENT_ENV = {
  CONTENT_POSTS_DIR: 'content/posts',
  CONTENT_TODAY: '2026-12-20',
}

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
  const damaged = source.replace('Pierwsza publikacja wyjatekxspotlight8731', TITLE_B_MARKER)
  writeFileSync(mdxPath, damaged, 'utf8')
  return {
    file: join('content', 'posts', ARTICLE_SLUG, 'index.mdx'),
    summary: 'Zmieniono tytuł publikacji-alfa w wydaniu B (symulacja wadliwego deployu).',
  }
}

/**
 * @param {string} repoRoot
 * @param {string} tempBase
 * @param {{ articleTitleA: string, articleTitleB: string }} titles
 */
async function runServedReleaseSwitchDrill(repoRoot, tempBase, titles) {
  const httpRoot = join(tempBase, 'http-isolated')
  mkdirSync(httpRoot, { recursive: true })

  const postsA = join(tempBase, 'posts-a-http')
  const postsB = join(tempBase, 'posts-b-http')
  cpSync(join(repoRoot, T05_FIXTURE), postsA, { recursive: true })
  cpSync(join(repoRoot, T05_FIXTURE), postsB, { recursive: true })
  applyReleaseBRootCause(postsB)

  const { workDir: workA } = createIsolatedWorkspace(repoRoot, join(httpRoot, 'ws-a'))
  const { workDir: workB } = createIsolatedWorkspace(repoRoot, join(httpRoot, 'ws-b'))
  seedPostsFromPath(workA, postsA)
  seedPostsFromPath(workB, postsB)

  for (const work of [workA, workB]) {
    runNpmScript(work, ['ci'])
    runNpmScript(work, ['run', 'build'], CONTENT_ENV)
  }

  const articlePath = `/artykuly/${ARTICLE_SLUG}`
  const portB = await reserveFreePort()
  const serverB = await startNextServer(workB, portB, CONTENT_ENV)
  let releaseBLive = null
  try {
    releaseBLive = await probeReleaseSurfaces({
      baseUrl: serverB.url,
      articlePath,
      articleTitleFragment: titles.articleTitleB,
      forbiddenArticleFragment: titles.articleTitleA,
      indexSlug: ARTICLE_SLUG,
      indexTitleFragment: titles.articleTitleB,
      forbiddenIndexTitleFragment: titles.articleTitleA,
    })
  } finally {
    await serverB.close()
  }

  const switchStarted = performance.now()
  const portA = await reserveFreePort()
  const serverA = await startNextServer(workA, portA, CONTENT_ENV)
  let releaseAAfterSwitch = null
  try {
    releaseAAfterSwitch = await probeReleaseSurfaces({
      baseUrl: serverA.url,
      articlePath,
      articleTitleFragment: titles.articleTitleA,
      forbiddenArticleFragment: titles.articleTitleB,
      indexSlug: ARTICLE_SLUG,
      indexTitleFragment: titles.articleTitleA,
      forbiddenIndexTitleFragment: titles.articleTitleB,
    })
  } finally {
    await serverA.close()
  }

  const switchDurationMs = Math.round(performance.now() - switchStarted)
  const ok = Boolean(releaseBLive?.ok && releaseAAfterSwitch?.ok)

  return {
    ok,
    switchDurationMs,
    releaseBLive,
    releaseAAfterSwitch,
  }
}

/**
 * @param {{
 *   repoRoot?: string,
 *   workParent?: string,
 *   includeHttpProbe?: boolean,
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
  const rollbackMs = performance.now() - rollbackStarted
  const matchesA =
    JSON.stringify(readRestoredFingerprint(contentRoot)) === JSON.stringify(snapshotA.fingerprint)

  const articleTitleA = articleTitleFromPosts(postsA, ARTICLE_SLUG)
  const articleTitleB = articleTitleFromPosts(postsB, ARTICLE_SLUG)
  const mdxA = readFileSync(join(postsA, ARTICLE_SLUG, 'index.mdx'), 'utf8')
  const mdxB = readFileSync(join(postsB, ARTICLE_SLUG, 'index.mdx'), 'utf8')
  const gitGate = exerciseGitRedeployGate({
    relativePath: rootCause.file,
    baselineContent: mdxA,
    brokenContent: mdxB,
    fixedContent: mdxA,
    brokenMarker: TITLE_B_MARKER,
  })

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
      note: 'Przywrócono snapshot A bez ponownej kompilacji katalogu treści',
    },
    redeployGate: {
      gitRootCauseFixRequired: true,
      affectedPath: rootCause.file,
      description: rootCause.summary,
      ...gitGate,
    },
    articleProbe: {
      slug: ARTICLE_SLUG,
      titleA: articleTitleA,
      titleB: articleTitleB,
    },
    httpProbe: null,
    ok: bDiffersFromA && matchesA && gitGate.ok,
    totalDurationMs: Math.round(performance.now() - drillStarted),
  }

  if (options.includeHttpProbe) {
    const httpDrill = await runServedReleaseSwitchDrill(repoRoot, tempBase, {
      articleTitleA,
      articleTitleB,
    })
    report.httpProbe = httpDrill
    report.ok = Boolean(report.ok && httpDrill.ok)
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
