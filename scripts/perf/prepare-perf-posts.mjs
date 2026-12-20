import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const t05 = join(root, 'tests/fixtures/t05-posts')
const us18p = join(root, 'tests/fixtures/us18-p-posts')
const target = join(root, 'tests/fixtures/us25-perf-posts')

export function preparePerfPostsDir() {
  if (existsSync(target)) {
    rmSync(target, { recursive: true, force: true })
  }
  mkdirSync(target, { recursive: true })
  for (const name of ['publikacja-alfa', 'publikacja-beta', 'publikacja-gamma', 'testowy-szkic']) {
    cpSync(join(t05, name), join(target, name), { recursive: true })
  }
  for (const name of ['eksperyment-najnowszy', 'eksperyment-starszy', 'analiza-serii']) {
    cpSync(join(us18p, name), join(target, name), { recursive: true })
  }
  return target
}

if (process.argv[1]?.endsWith('prepare-perf-posts.mjs')) {
  console.log(preparePerfPostsDir())
}
