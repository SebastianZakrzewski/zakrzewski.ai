import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const GENERATED = join(process.cwd(), 'src/features/content/generated')
const PUBLIC_POSTS = join(process.cwd(), 'public/posts')
const PUBLIC_SEARCH = join(process.cwd(), 'public/search')

function copyDir(source, target) {
  if (!existsSync(source)) return
  mkdirSync(target, { recursive: true })
  cpSync(source, target, { recursive: true })
}

export function snapshotContentArtifacts() {
  const dir = mkdtempSync(join(tmpdir(), 'us25-snapshot-'))
  copyDir(GENERATED, join(dir, 'generated'))
  copyDir(PUBLIC_POSTS, join(dir, 'public-posts'))
  copyDir(PUBLIC_SEARCH, join(dir, 'public-search'))
  return dir
}

export function restoreContentArtifacts(snapshotDir) {
  rmSync(GENERATED, { recursive: true, force: true })
  rmSync(PUBLIC_POSTS, { recursive: true, force: true })
  rmSync(PUBLIC_SEARCH, { recursive: true, force: true })

  copyDir(join(snapshotDir, 'generated'), GENERATED)
  copyDir(join(snapshotDir, 'public-posts'), PUBLIC_POSTS)
  copyDir(join(snapshotDir, 'public-search'), PUBLIC_SEARCH)

  rmSync(snapshotDir, { recursive: true, force: true })
}
