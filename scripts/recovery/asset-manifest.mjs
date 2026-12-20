import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

/** @typedef {{ version: 1, generatedAt: string, root: string, files: Record<string, string> }} AssetManifest */

const IMAGE_EXTENSIONS = new Set(['.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.avif'])

/**
 * @param {string} filePath
 * @returns {Promise<string>}
 */
export function sha256File(filePath) {
  return new Promise((resolvePromise, reject) => {
    const hash = createHash('sha256')
    const stream = createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolvePromise(hash.digest('hex')))
    stream.on('error', reject)
  })
}

/**
 * @param {string} dir
 * @param {string} root
 * @param {string[]} acc
 */
function walkIllustrationFiles(dir, root, acc) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (
        entry.name === 'posts' &&
        relative(root, full).replaceAll('\\', '/').startsWith('public/')
      ) {
        continue
      }
      if (
        entry.name === 'search' &&
        relative(root, full).replaceAll('\\', '/').startsWith('public/')
      ) {
        continue
      }
      walkIllustrationFiles(full, root, acc)
      continue
    }
    if (!entry.isFile()) continue
    const ext = entry.name.includes('.')
      ? entry.name.slice(entry.name.lastIndexOf('.')).toLowerCase()
      : ''
    if (!IMAGE_EXTENSIONS.has(ext)) continue
    acc.push(full)
  }
}

/**
 * Ścieżki źródłowe ilustracji i mediów statycznych (bez artefaktów budowy w public/posts i public/search).
 *
 * @param {string} repoRoot
 */
export function listIllustrationPaths(repoRoot) {
  const root = resolve(repoRoot)
  const paths = []
  walkIllustrationFiles(join(root, 'public'), root, paths)
  walkIllustrationFiles(join(root, 'content', 'posts'), root, paths)
  paths.sort((a, b) => a.localeCompare(b))
  return paths
}

/**
 * @param {string} repoRoot
 * @param {{ generatedAt?: string }} [options]
 * @returns {Promise<AssetManifest>}
 */
export async function generateAssetManifest(repoRoot, options = {}) {
  const root = resolve(repoRoot)
  const paths = listIllustrationPaths(root)
  /** @type {Record<string, string>} */
  const files = {}
  for (const absolute of paths) {
    const key = relative(root, absolute).replaceAll('\\', '/')
    files[key] = await sha256File(absolute)
  }
  return {
    version: 1,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    root: root,
    files,
  }
}

/**
 * @param {AssetManifest} manifest
 * @param {string} targetPath
 */
export function writeAssetManifest(manifest, targetPath) {
  writeFileSync(targetPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

/**
 * @param {string} manifestPath
 * @param {string} repoRoot
 * @returns {Promise<{ ok: boolean, mismatches: Array<{ path: string, kind: 'missing' | 'extra' | 'hash', expected?: string, actual?: string }> }>}
 */
export async function verifyAssetManifest(manifestPath, repoRoot) {
  const root = resolve(repoRoot)
  const manifest = /** @type {AssetManifest} */ (JSON.parse(readFileSync(manifestPath, 'utf8')))
  const mismatches = []
  const expectedKeys = Object.keys(manifest.files).sort()

  for (const relPath of expectedKeys) {
    const absolute = join(root, relPath)
    let actual
    try {
      actual = await sha256File(absolute)
    } catch {
      mismatches.push({ path: relPath, kind: 'missing', expected: manifest.files[relPath] })
      continue
    }
    if (actual !== manifest.files[relPath]) {
      mismatches.push({
        path: relPath,
        kind: 'hash',
        expected: manifest.files[relPath],
        actual,
      })
    }
  }

  const currentPaths = new Set(
    listIllustrationPaths(root).map((p) => relative(root, p).replaceAll('\\', '/')),
  )
  for (const relPath of currentPaths) {
    if (!(relPath in manifest.files)) {
      mismatches.push({ path: relPath, kind: 'extra' })
    }
  }

  return { ok: mismatches.length === 0, mismatches }
}
