import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import {
  generateAssetManifest,
  verifyAssetManifest,
  writeAssetManifest,
} from './asset-manifest.mjs'
import { probeReleaseSurfaces } from './http-probe.mjs'
import { articleTitleFromPosts } from './release-snapshot.mjs'
import { reserveFreePort, runNpmScript, startNextServer } from './isolated-workspace.mjs'

const T05_FIXTURE = 'tests/fixtures/t05-posts'
const ARTICLE_SLUG = 'publikacja-alfa'
const CORRUPT_REL_PATH = 'content/posts/publikacja-alfa/okladka.webp'
export const RPO_LIMIT_MS = 24 * 60 * 60 * 1000
export const RTO_LIMIT_MS = 4 * 60 * 60 * 1000

const BACKUP_ENTRIES = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'next.config.mjs',
  'eslint.config.mjs',
  '.prettierrc',
  '.prettierignore',
  '.nvmrc',
  'src',
  'scripts',
  'assets',
  'public/images',
  'ops',
  'content/posts',
]

function gitSha() {
  const result = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' })
  return result.status === 0 ? result.stdout.trim() : 'unknown'
}

/**
 * @param {string} sourceRoot
 * @param {string} bundleDir
 * @param {string} fixturesPostsDir
 */
export async function createIndependentBackupBundle(sourceRoot, bundleDir, fixturesPostsDir) {
  const root = resolve(sourceRoot)
  for (const entry of BACKUP_ENTRIES) {
    const source = entry === 'content/posts' ? resolve(fixturesPostsDir) : join(root, entry)
    if (!existsSync(source)) {
      throw new Error(`Brakuje źródła kopii zapasowej: ${entry}`)
    }
    const target = join(bundleDir, entry)
    if (entry === 'content/posts') {
      cpSync(source, target, { recursive: true })
      continue
    }
    cpSync(source, target, { recursive: true })
  }

  const manifest = await generateAssetManifest(bundleDir, {
    generatedAt: new Date().toISOString(),
  })
  const manifestPath = join(bundleDir, 'ops', 'illustrations-manifest.sha256.json')
  writeAssetManifest(manifest, manifestPath)
  const archivePath = join(bundleDir, '..', 'backup-bundle.tar')
  tarDirectory(bundleDir, archivePath)
  return { bundleDir, archivePath, manifestPath, manifest }
}

/**
 * @param {string} cleanArchivePath
 * @param {string} destArchivePath
 * @param {'corrupt' | 'missing'} mutation
 */
export function repackArchiveWithIllustrationFault(cleanArchivePath, destArchivePath, mutation) {
  const stage = mkdtempSync(join(tmpdir(), 'us29-n25-repack-'))
  try {
    extractTar(cleanArchivePath, stage)
    const target = join(stage, CORRUPT_REL_PATH)
    if (!existsSync(target)) {
      throw new Error(`Brakuje pliku w archiwum kopii: ${CORRUPT_REL_PATH}`)
    }
    if (mutation === 'corrupt') {
      const original = readFileSync(target)
      writeFileSync(target, Buffer.concat([original, Buffer.from([0xff])]))
    } else {
      rmSync(target)
    }
    tarDirectory(stage, destArchivePath)
    return destArchivePath
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}

/**
 * @param {string} archivePath
 * @param {string} manifestPath
 * @param {string} extractDir
 */
export async function verifyExtractedBackupChecksums(archivePath, manifestPath, extractDir) {
  mkdirSync(extractDir, { recursive: true })
  extractTar(archivePath, extractDir)
  return verifyAssetManifest(manifestPath, extractDir)
}

function tarDirectory(dir, archivePath) {
  const result = spawnSync('tar', ['-cf', archivePath, '-C', dir, '.'], { encoding: 'utf8' })
  if (result.status !== 0) {
    throw new Error(`tar nie powiodło się: ${result.stderr}`)
  }
  return archivePath
}

function extractTar(archivePath, destDir) {
  mkdirSync(destDir, { recursive: true })
  const result = spawnSync('tar', ['-xf', archivePath, '-C', destDir], { encoding: 'utf8' })
  if (result.status !== 0) {
    throw new Error(`tar extract nie powiodło się: ${result.stderr}`)
  }
}

/**
 * @param {{
 *   repoRoot?: string,
 *   backupAgeMs?: number,
 *   corruptIllustration?: boolean,
 *   missingIllustration?: boolean,
 *   includeHttpProbe?: boolean,
 *   keepWork?: boolean,
 *   skipBuild?: boolean,
 * }} [options]
 */
export async function runUs29N25RestoreDrill(options = {}) {
  const repoRoot = options.repoRoot ?? process.cwd()
  const drillStarted = performance.now()
  const confirmationAt = new Date()
  const backupCapturedAt = new Date(
    confirmationAt.getTime() - (options.backupAgeMs ?? 2 * 60 * 60 * 1000),
  )

  const tempBase = mkdtempSync(join(tmpdir(), 'us29-n25-'))
  const bundleDir = join(tempBase, 'backup-bundle')
  const restoreRoot = join(tempBase, 'restore')
  const fixturesPosts = join(repoRoot, T05_FIXTURE)

  const backupStarted = performance.now()
  const backup = await createIndependentBackupBundle(repoRoot, bundleDir, fixturesPosts)
  const backupDurationMs = performance.now() - backupStarted

  let archiveForRestore = backup.archivePath
  let negativeDrill = null
  if (options.corruptIllustration) {
    archiveForRestore = join(tempBase, 'backup-bundle-corrupt.tar')
    repackArchiveWithIllustrationFault(backup.archivePath, archiveForRestore, 'corrupt')
    negativeDrill = { kind: 'corrupt', path: CORRUPT_REL_PATH, insideArchive: true }
  } else if (options.missingIllustration) {
    archiveForRestore = join(tempBase, 'backup-bundle-missing.tar')
    repackArchiveWithIllustrationFault(backup.archivePath, archiveForRestore, 'missing')
    negativeDrill = { kind: 'missing', path: CORRUPT_REL_PATH, insideArchive: true }
  }

  const verifyDir = join(tempBase, 'verify-extract')
  const restoreStarted = performance.now()
  const manifestCheck = await verifyExtractedBackupChecksums(
    archiveForRestore,
    backup.manifestPath,
    verifyDir,
  )

  /** @type {Record<string, unknown>} */
  const report = {
    kind: 'us29-n25-restore',
    requirement: 'N25',
    acceptance: options.corruptIllustration || options.missingIllustration ? 'AC29-N' : 'AC29-B',
    gitSha: gitSha(),
    backup: {
      capturedAt: backupCapturedAt.toISOString(),
      bundleArchive: archiveForRestore,
      manifestPath: 'ops/illustrations-manifest.sha256.json',
      manifestFileCount: Object.keys(backup.manifest.files).length,
      createDurationMs: Math.round(backupDurationMs),
    },
    rpo: {
      limitHours: 24,
      backupAgeMs: confirmationAt.getTime() - backupCapturedAt.getTime(),
      withinLimit: confirmationAt.getTime() - backupCapturedAt.getTime() <= RPO_LIMIT_MS,
    },
    checksum: manifestCheck,
    negativeDrill,
    restore: null,
    httpProbe: null,
    ok: false,
    totalDurationMs: 0,
  }

  if (options.corruptIllustration || options.missingIllustration) {
    const expectedKind = options.corruptIllustration ? 'hash' : 'missing'
    const offending = manifestCheck.mismatches.find(
      (m) => m.path === CORRUPT_REL_PATH && m.kind === expectedKind,
    )
    report.ok = !manifestCheck.ok && Boolean(offending)
    report.restore = {
      skipped: true,
      reason: 'checksum_failure_blocks_restore',
      offendingPath: offending?.path,
    }
    report.rto = {
      limitHours: 4,
      restoreDurationMs: Math.round(performance.now() - restoreStarted),
      withinLimit: true,
    }
    report.totalDurationMs = Math.round(performance.now() - drillStarted)
    if (!options.keepWork) rmSync(tempBase, { recursive: true, force: true })
    return report
  }

  if (!manifestCheck.ok) {
    report.restore = {
      skipped: true,
      reason: 'unexpected_checksum_failure',
      mismatches: manifestCheck.mismatches,
    }
    report.totalDurationMs = Math.round(performance.now() - drillStarted)
    if (!options.keepWork) rmSync(tempBase, { recursive: true, force: true })
    return report
  }

  mkdirSync(restoreRoot, { recursive: true })
  extractTar(archiveForRestore, restoreRoot)

  if (options.skipBuild) {
    const restoreDurationMs = performance.now() - restoreStarted
    report.restore = { skippedBuild: true, restoreDurationMs: Math.round(restoreDurationMs) }
    report.rto = {
      limitHours: 4,
      restoreDurationMs: Math.round(restoreDurationMs),
      withinLimit: restoreDurationMs <= RTO_LIMIT_MS,
    }
    report.rpo.withinLimit = report.rpo.backupAgeMs <= RPO_LIMIT_MS
    report.ok = manifestCheck.ok && report.rpo.withinLimit && report.rto.withinLimit
    if (!report.rpo.withinLimit || !report.rto.withinLimit) {
      report.limitBreach = {
        rpo: !report.rpo.withinLimit,
        rto: !report.rto.withinLimit,
      }
    }
    report.totalDurationMs = Math.round(performance.now() - drillStarted)
    if (!options.keepWork) rmSync(tempBase, { recursive: true, force: true })
    return report
  }

  runNpmScript(restoreRoot, ['ci'])
  const buildStarted = performance.now()
  runNpmScript(restoreRoot, ['run', 'build'], {
    CONTENT_POSTS_DIR: 'content/posts',
    CONTENT_TODAY: '2026-12-20',
  })
  const buildMs = performance.now() - buildStarted
  const restoreDurationMs = performance.now() - restoreStarted

  const postsDir = join(restoreRoot, 'content', 'posts')
  const articleTitle = articleTitleFromPosts(postsDir, ARTICLE_SLUG)
  let httpProbe = null
  if (options.includeHttpProbe !== false) {
    const port = await reserveFreePort()
    const server = await startNextServer(restoreRoot, port, {
      CONTENT_POSTS_DIR: 'content/posts',
      CONTENT_TODAY: '2026-12-20',
    })
    try {
      httpProbe = await probeReleaseSurfaces({
        baseUrl: server.url,
        articlePath: `/artykuly/${ARTICLE_SLUG}`,
        articleTitleFragment: articleTitle,
        indexSlug: ARTICLE_SLUG,
        indexTitleFragment: articleTitle,
      })
      const coverPath = `/posts/${ARTICLE_SLUG}/okladka.webp`
      const cover = await fetch(`${server.url}${coverPath}`)
      httpProbe.cover = { path: coverPath, status: cover.status, ok: cover.ok }
      httpProbe.ok = Boolean(httpProbe.ok && cover.ok)
    } finally {
      await server.close()
    }
  }

  report.restore = {
    targetDir: restoreRoot,
    npmCi: true,
    buildDurationMs: Math.round(buildMs),
    restoreDurationMs: Math.round(restoreDurationMs),
  }
  report.httpProbe = httpProbe
  report.rto = {
    limitHours: 4,
    restoreDurationMs: Math.round(restoreDurationMs),
    withinLimit: restoreDurationMs <= RTO_LIMIT_MS,
  }
  report.rpo.withinLimit = report.rpo.backupAgeMs <= RPO_LIMIT_MS
  const httpRequired = options.includeHttpProbe !== false
  const httpOk = !httpRequired || Boolean(httpProbe?.ok)
  report.ok = Boolean(
    manifestCheck.ok && httpOk && report.rpo.withinLimit && report.rto.withinLimit,
  )
  if (!report.rpo.withinLimit || !report.rto.withinLimit) {
    report.limitBreach = {
      rpo: !report.rpo.withinLimit,
      rto: !report.rto.withinLimit,
    }
  }
  report.totalDurationMs = Math.round(performance.now() - drillStarted)

  if (!options.keepWork) rmSync(tempBase, { recursive: true, force: true })
  else report.workDir = tempBase

  return report
}
