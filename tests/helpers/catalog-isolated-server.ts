import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from 'node:net'
import { execSync, spawn, type ChildProcess } from 'node:child_process'

const ROOT = process.cwd()
const COVER = join(ROOT, 'tests/fixtures/t05-posts/publikacja-alfa/okladka.webp')
const TODAY = '2026-12-20'
const PREVIEW_TOKEN = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

function isolatedProcessEnv(port: number): NodeJS.ProcessEnv {
  const env = { ...process.env }
  delete env.APP_ENV
  delete env.VERCEL_ENV
  return {
    ...env,
    SITE_URL: `http://127.0.0.1:${port}`,
    PREVIEW_ACCESS_TOKEN: PREVIEW_TOKEN,
  }
}

export type CatalogPostSpec = {
  slug: string
  title?: string
  format: 'explainer' | 'experiment'
  category?: 'ai' | 'technology' | 'business'
  series?: string
  publishedAt: string
}

function writePostsFromSpecs(postsDir: string, specs: CatalogPostSpec[]): string[] {
  mkdirSync(postsDir, { recursive: true })
  const slugs: string[] = []
  for (const spec of specs) {
    slugs.push(spec.slug)
    const dir = join(postsDir, spec.slug)
    mkdirSync(dir, { recursive: true })
    copyFileSync(COVER, join(dir, 'okladka.webp'))
    const category = spec.category ?? 'ai'
    const seriesLine = spec.series ? `\n  series: '${spec.series}',` : ''
    const experimentBlock =
      spec.format === 'experiment'
        ? `,
  experiment: { stage: 'plan', question: 'Pytanie badawcze US24?' }`
        : ''
    writeFileSync(
      join(dir, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: '${spec.title ?? spec.slug}',
  lead: 'Lead testowy.',
  author: 'sebastian-zakrzewski',
  category: '${category}',
  format: '${spec.format}',${seriesLine}
  publishedAt: '${spec.publishedAt}',
  cover: { file: 'okladka.webp', alt: 'Okładka testowa.' }${experimentBlock}
}

Treść testowa archiwum.
`,
      'utf8',
    )
  }
  return slugs
}

function writePosts(postsDir: string, count: number, slugPrefix: string): string[] {
  const specs: CatalogPostSpec[] = []
  for (let index = 0; index < count; index += 1) {
    specs.push({
      slug: `${slugPrefix}-${String(index + 1).padStart(2, '0')}`,
      format: 'explainer',
      publishedAt: `2026-12-${String(20 - (index % 10)).padStart(2, '0')}`,
    })
  }
  return writePostsFromSpecs(postsDir, specs)
}

/** Dokładnie 3 explainer → 1 wyróżniony + para `data-count="2"`. */
export function us24ArchivePairCatalogSpecs(): CatalogPostSpec[] {
  return [1, 2, 3].map((n) => ({
    slug: `us24-pair-${String(n).padStart(2, '0')}`,
    format: 'explainer' as const,
    publishedAt: `2026-12-${String(20 - n).padStart(2, '0')}`,
  }))
}

export function us24LayoutCatalogSpecs(): CatalogPostSpec[] {
  const specs: CatalogPostSpec[] = []
  for (let index = 0; index < 8; index += 1) {
    specs.push({
      slug: `us24-arch-${String(index + 1).padStart(2, '0')}`,
      format: 'explainer',
      publishedAt: `2026-12-${String(20 - index).padStart(2, '0')}`,
    })
  }
  for (let index = 0; index < 4; index += 1) {
    specs.push({
      slug: `us24-lab-${String(index + 1).padStart(2, '0')}`,
      title: `Eksperyment laboratorium US24 ${index + 1}`,
      format: 'experiment',
      series: 'laboratory',
      publishedAt: `2026-11-${String(28 - index).padStart(2, '0')}`,
    })
  }
  return specs
}

export async function prepareCatalogServerFromSpecs(specs: CatalogPostSpec[]): Promise<{
  baseURL: string
  slugs: string[]
  cleanup: () => Promise<void>
  port: number
}> {
  const port = await getFreePort()
  const work = cloneWorkspace()
  const postsDir = join(work, 'tests', 'catalog-synthetic-posts')
  rmSync(postsDir, { recursive: true, force: true })
  const slugs = specs.length > 0 ? writePostsFromSpecs(postsDir, specs) : []
  if (specs.length === 0) mkdirSync(postsDir, { recursive: true })
  buildWorkspace(work, postsDir, port)
  const built = readFileSync(join(work, 'src/features/content/generated/content-build.ts'), 'utf8')
  const publicSection = built.split('export const draftPosts')[0] ?? built
  const builtCount = [...publicSection.matchAll(/"slug":/g)].length
  if (builtCount !== specs.length) {
    throw new Error(`Oczekiwano ${specs.length} publikacji w buildzie, jest ${builtCount}.`)
  }
  const child = startServer(work, port)
  await waitForServer(port, child)
  return {
    baseURL: `http://127.0.0.1:${port}`,
    slugs,
    port,
    cleanup: () => stopServerAndRemoveWork(child, work, port),
  }
}

export async function prepareUs24LayoutCatalog(): Promise<{
  baseURL: string
  slugs: string[]
  cleanup: () => Promise<void>
  port: number
}> {
  return prepareCatalogServerFromSpecs(us24LayoutCatalogSpecs())
}

function cloneWorkspace(): string {
  const work = mkdtempSync(join(tmpdir(), 'catalog-ws-'))
  const names = [
    'package.json',
    'package-lock.json',
    'next.config.mjs',
    'tsconfig.json',
    'eslint.config.mjs',
    'playwright.config.ts',
    'src',
    'scripts',
    'public',
    'content',
    'tests',
  ]
  for (const name of names) {
    cpSync(join(ROOT, name), join(work, name), { recursive: true })
  }
  symlinkSync(join(ROOT, 'node_modules'), join(work, 'node_modules'), 'dir')
  return work
}

function buildWorkspace(work: string, postsDir: string, port: number): void {
  const env = {
    ...isolatedProcessEnv(port),
    CONTENT_POSTS_DIR: postsDir,
    CONTENT_TODAY: TODAY,
  }
  rmSync(join(work, '.next'), { recursive: true, force: true })
  rmSync(join(ROOT, 'node_modules', '.cache'), { recursive: true, force: true })
  execSync('node scripts/build-content.mjs', { cwd: work, env, stdio: 'pipe' })
  execSync('npx next build --webpack', { cwd: work, env, stdio: 'pipe' })
}

async function releasePort(port: number): Promise<void> {
  try {
    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' })
  } catch {
    // port wolny
  }
  await new Promise((resolve) => setTimeout(resolve, 400))
}

function killProcessGroup(pid: number | undefined, signal: NodeJS.Signals): void {
  if (pid === undefined) return
  try {
    process.kill(-pid, signal)
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? (error as NodeJS.ErrnoException).code
        : undefined
    if (code !== 'ESRCH') throw error
  }
}

function startServer(work: string, port: number): ChildProcess {
  const nextBin = join(work, 'node_modules/next/dist/bin/next')
  return spawn(
    process.execPath,
    [nextBin, 'start', '--hostname', '127.0.0.1', `--port`, String(port)],
    {
      cwd: work,
      env: isolatedProcessEnv(port),
      stdio: 'pipe',
      detached: true,
    },
  )
}

async function waitForServer(port: number, child: ChildProcess): Promise<void> {
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`next start zakończył się (kod ${child.exitCode}) na porcie ${port}.`)
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/artykuly`)
      if (response.ok) return
    } catch {
      // retry
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Serwer na porcie ${port} nie wystartował na czas.`)
}

async function stopServerAndRemoveWork(
  child: ChildProcess,
  work: string,
  port: number,
): Promise<void> {
  if (child.pid !== undefined && child.exitCode === null) {
    killProcessGroup(child.pid, 'SIGTERM')
    await new Promise<void>((resolve) => {
      const forceKill = setTimeout(() => {
        killProcessGroup(child.pid, 'SIGKILL')
        resolve()
      }, 3000)
      child.once('exit', () => {
        clearTimeout(forceKill)
        resolve()
      })
    })
  }
  await releasePort(port)
  try {
    rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  } catch {
    // ignore cleanup races
  }
}

export async function prepareCatalogServer(
  postCount: number,
  slugPrefix = 'us24-post',
): Promise<{
  baseURL: string
  slugs: string[]
  cleanup: () => Promise<void>
  port: number
}> {
  const port = await getFreePort()
  const work = cloneWorkspace()
  const postsDir = join(work, 'tests', 'catalog-synthetic-posts')
  rmSync(postsDir, { recursive: true, force: true })
  const slugs = postCount > 0 ? writePosts(postsDir, postCount, slugPrefix) : []
  if (postCount === 0) mkdirSync(postsDir, { recursive: true })
  buildWorkspace(work, postsDir, port)
  const built = readFileSync(join(work, 'src/features/content/generated/content-build.ts'), 'utf8')
  const publicSection = built.split('export const draftPosts')[0] ?? built
  const builtCount = [...publicSection.matchAll(/"slug":/g)].length
  if (builtCount !== postCount) {
    throw new Error(`Oczekiwano ${postCount} publikacji w buildzie, jest ${builtCount}.`)
  }
  const child = startServer(work, port)
  await waitForServer(port, child)
  return {
    baseURL: `http://127.0.0.1:${port}`,
    slugs,
    port,
    cleanup: () => stopServerAndRemoveWork(child, work, port),
  }
}
