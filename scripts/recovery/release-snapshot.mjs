import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildContentArtifacts } from '../../src/features/content/build-catalog.ts'

export const HOME_TAGLINE = 'Zrozumieć AI. Zrozumieć przyszłość.'

/**
 * @param {string} body
 */
export function sha256Text(body) {
  return createHash('sha256').update(body).digest('hex')
}

/**
 * @param {string} workDir
 * @param {string} postsDir
 * @param {{ releaseId: string, gitSha?: string }} meta
 */
export function buildReleaseArtifacts(workDir, postsDir, meta) {
  const generatedDir = join(workDir, 'generated', meta.releaseId)
  const publicAssetsDir = join(workDir, 'public', 'posts')
  const publicSearchDir = join(workDir, 'public', 'search')
  mkdirSync(generatedDir, { recursive: true })
  const result = buildContentArtifacts({
    cwd: workDir,
    postsDir,
    generatedDir,
    publicAssetsDir,
    publicSearchDir,
  })
  const fingerprintPath = join(generatedDir, 'build-fingerprint.json')
  const fingerprint = JSON.parse(readFileSync(fingerprintPath, 'utf8'))
  const indexBody = readFileSync(
    join(publicSearchDir, `index.${result.searchIndexHash}.json`),
    'utf8',
  )
  const contentBuild = readFileSync(join(generatedDir, 'content-build.ts'), 'utf8')

  const snapshotRoot = join(workDir, 'snapshots', meta.releaseId)
  const snapshotGenerated = join(snapshotRoot, 'generated')
  const snapshotPosts = join(snapshotRoot, 'public-posts')
  const snapshotSearch = join(snapshotRoot, 'public-search')
  rmSync(snapshotRoot, { recursive: true, force: true })
  mkdirSync(snapshotRoot, { recursive: true })
  cpSync(generatedDir, snapshotGenerated, { recursive: true })
  cpSync(publicAssetsDir, snapshotPosts, { recursive: true })
  cpSync(publicSearchDir, snapshotSearch, { recursive: true })

  return {
    ...result,
    meta: {
      releaseId: meta.releaseId,
      gitSha: meta.gitSha ?? 'unknown',
      builtAt: new Date().toISOString(),
    },
    fingerprint,
    indexBodySha256: sha256Text(indexBody),
    contentBuildSha256: sha256Text(contentBuild),
    paths: {
      generatedDir: snapshotGenerated,
      publicAssetsDir: snapshotPosts,
      publicSearchDir: snapshotSearch,
    },
  }
}

/**
 * @param {ReturnType<typeof buildReleaseArtifacts>} snapshot
 * @param {string} articleSlug
 */
export function articleTitleFromPosts(postsDir, articleSlug) {
  const source = readFileSync(join(postsDir, articleSlug, 'index.mdx'), 'utf8')
  const match = source.match(/title:\s*['"]([^'"]+)['"]/)
  return match?.[1] ?? ''
}

/**
 * @param {ReturnType<typeof buildReleaseArtifacts>} a
 * @param {ReturnType<typeof buildReleaseArtifacts>} b
 */
export function releaseFingerprintsMatch(a, b) {
  return (
    a.searchIndexHash === b.searchIndexHash &&
    a.indexBodySha256 === b.indexBodySha256 &&
    a.contentBuildSha256 === b.contentBuildSha256 &&
    JSON.stringify(a.fingerprint) === JSON.stringify(b.fingerprint)
  )
}

/**
 * @param {string} destDir
 * @param {ReturnType<typeof buildReleaseArtifacts>} snapshot
 */
export function readRestoredFingerprint(contentRoot) {
  const path = join(contentRoot, 'generated', 'active', 'build-fingerprint.json')
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function restoreReleaseArtifactTree(destDir, snapshot) {
  const targetGenerated = join(destDir, 'generated', 'active')
  const targetPosts = join(destDir, 'public', 'posts')
  const targetSearch = join(destDir, 'public', 'search')
  rmSync(targetGenerated, { recursive: true, force: true })
  rmSync(targetPosts, { recursive: true, force: true })
  rmSync(targetSearch, { recursive: true, force: true })
  cpSync(snapshot.paths.generatedDir, targetGenerated, { recursive: true })
  cpSync(snapshot.paths.publicAssetsDir, targetPosts, { recursive: true })
  cpSync(snapshot.paths.publicSearchDir, targetSearch, { recursive: true })
  return { targetGenerated, targetPosts, targetSearch }
}

/**
 * @param {string} filePath
 * @param {unknown} data
 */
export function writeJsonReport(filePath, data) {
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}
