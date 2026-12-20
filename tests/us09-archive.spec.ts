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
import { expect, test } from '@playwright/test'

test.use({ javaScriptEnabled: true })

const desktop = { width: 1200, height: 820 }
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

function writePosts(postsDir: string, count: number): string[] {
  mkdirSync(postsDir, { recursive: true })
  const slugs: string[] = []
  for (let index = 0; index < count; index += 1) {
    const slug = `us09-post-${String(index + 1).padStart(2, '0')}`
    slugs.push(slug)
    const dir = join(postsDir, slug)
    mkdirSync(dir, { recursive: true })
    copyFileSync(COVER, join(dir, 'okladka.webp'))
    writeFileSync(
      join(dir, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: 'US09 ${slug}',
  lead: 'Lead US09.',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'explainer',
  publishedAt: '2026-12-${String(20 - index).padStart(2, '0')}',
  cover: { file: 'okladka.webp', alt: 'Okładka US09.' },
}

Treść testowa US09.
`,
      'utf8',
    )
  }
  return slugs
}

function cloneWorkspace(): string {
  const work = mkdtempSync(join(tmpdir(), 'us09-ws-'))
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
    const source = join(ROOT, name)
    cpSync(source, join(work, name), { recursive: true })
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
  execSync('node scripts/build-content.mjs', { cwd: work, env, stdio: 'inherit' })
  execSync('npx next build --webpack', { cwd: work, env, stdio: 'inherit' })
}

async function assertArchiveShowMoreLink(port: number): Promise<void> {
  const html = await (await fetch(`http://127.0.0.1:${port}/artykuly`)).text()
  if (!html.includes('data-testid="archive-show-more"')) return
  if (!/<a[^>]+data-testid="archive-show-more"/.test(html)) {
    throw new Error(`Izolowany serwer na porcie ${port} nie zwraca linku „Pokaż więcej”.`)
  }
}

async function releasePort(port: number): Promise<void> {
  try {
    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' })
  } catch {
    // port wolny lub brak fuser
  }
  try {
    const pids = execSync(`lsof -ti :${port} -sTCP:LISTEN`, { encoding: 'utf8' }).trim()
    if (pids) {
      for (const pid of pids.split('\n')) {
        if (pid) process.kill(Number(pid), 'SIGTERM')
      }
    }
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

function publicSlugCountInBuild(work: string): number {
  const source = readFileSync(join(work, 'src/features/content/generated/content-build.ts'), 'utf8')
  const publicSection = source.split('export const draftPosts')[0] ?? source
  return [...publicSection.matchAll(/"slug":/g)].length
}

async function waitForServer(port: number, child: ChildProcess): Promise<void> {
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `Proces next start zakończył się (kod ${child.exitCode}). Port ${port} jest prawdopodobnie zajęty.`,
      )
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/artykuly`)
      if (!response.ok) continue
      const html = await response.text()
      const chunkPath = html.match(/src="(\/_next\/static\/chunks\/webpack-[^"]+)"/)?.[1]
      if (!chunkPath) continue
      const chunk = await fetch(`http://127.0.0.1:${port}${chunkPath}`)
      if (chunk.status === 200) return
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
    // Proces mógł zostawić uchwyty; nie psuj wyniku testu po udanych asercjach.
  }
}

async function prepareCatalogServer(postCount: number): Promise<{
  baseURL: string
  slugs: string[]
  cleanup: () => Promise<void>
  port: number
}> {
  const port = await getFreePort()
  const work = cloneWorkspace()
  const postsDir = join(work, 'tests', 'us09-synthetic-posts')
  rmSync(postsDir, { recursive: true, force: true })
  const slugs = postCount > 0 ? writePosts(postsDir, postCount) : []
  if (postCount === 0) mkdirSync(postsDir, { recursive: true })
  buildWorkspace(work, postsDir, port)
  const builtCount = publicSlugCountInBuild(work)
  if (builtCount !== postCount) {
    throw new Error(`Oczekiwano ${postCount} publikacji w buildzie, jest ${builtCount}.`)
  }
  const child = startServer(work, port)
  await waitForServer(port, child)
  await assertArchiveShowMoreLink(port)
  const baseURL = `http://127.0.0.1:${port}`
  return {
    baseURL,
    slugs,
    port,
    cleanup: () => stopServerAndRemoveWork(child, work, port),
  }
}

test.describe('US09 · Przeglądanie archiwum', () => {
  test.describe.configure({ mode: 'serial' })
  test('AC09-B (3 wpisy): para kart w równych kolumnach na desktopie', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/artykuly')
    await expect(page.getByTestId('archive-featured')).toBeVisible()
    const grid = page.getByTestId('article-card-list')
    await expect(grid).toHaveAttribute('data-count', '2')
    const cards = page.getByTestId('article-card')
    await expect(cards).toHaveCount(3)
    const second = await cards.nth(1).boundingBox()
    const third = await cards.nth(2).boundingBox()
    expect(second).not.toBeNull()
    expect(third).not.toBeNull()
    expect(second!.width).toBeCloseTo(third!.width, 0)
    await expect(page.getByTestId('archive-show-more')).toHaveCount(0)
  })

  test('AC09-P: 8 wpisów — wyróżnienie, sześć kart, doładowanie ósmego', async ({ page }) => {
    test.setTimeout(180_000)
    const server = await prepareCatalogServer(8)
    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
      await expect(page).toHaveURL(new RegExp(`127\\.0\\.0\\.1:${server.port}/artykuly`))

      const cards = page.getByTestId('article-card')
      await expect(cards).toHaveCount(7)
      const beforeSlugs = await cards.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-slug')).filter(Boolean),
      )
      expect(new Set(beforeSlugs).size).toBe(7)
      expect(beforeSlugs[0]).toBe(server.slugs[0])

      const showMore = page.getByRole('link', { name: 'Pokaż więcej' })
      await showMore.scrollIntoViewIfNeeded()
      await showMore.click()
      await expect(page).toHaveURL(/widoczne=7/)
      await expect(cards).toHaveCount(8)
      const afterSlugs = await cards.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-slug')),
      )
      expect(afterSlugs).toEqual(server.slugs)
      expect(new Set(afterSlugs).size).toBe(8)
      await expect(page.getByTestId('archive-show-more')).toHaveCount(0)
    } finally {
      await server.cleanup()
    }
  })

  test('AC09-N: brak publikacji — komunikat, bez wyróżnienia i przycisku', async ({ page }) => {
    test.setTimeout(180_000)
    const server = await prepareCatalogServer(0)
    try {
      await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
      await expect(page.getByText('Brak publikacji w bieżącym katalogu.')).toBeVisible()
      await expect(page.getByTestId('archive-featured')).toHaveCount(0)
      await expect(page.getByTestId('archive-show-more')).toHaveCount(0)
      await expect(page.getByTestId('article-card')).toHaveCount(0)
    } finally {
      await server.cleanup()
    }
  })

  test('AC09-B (7 wpisów): pełna lista bez przycisku na desktopie', async ({ page }) => {
    test.setTimeout(180_000)
    const server = await prepareCatalogServer(7)
    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
      await expect(page.getByTestId('article-card')).toHaveCount(7)
      await expect(page.getByTestId('archive-show-more')).toHaveCount(0)
      const slugs = await page
        .getByTestId('article-card')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-slug')))
      expect(slugs).toEqual(server.slugs)
    } finally {
      await server.cleanup()
    }
  })

  test('filtry z main: ?kategoria=ai ukrywa wyróżnienie i zachowuje listę', async ({ page }) => {
    await page.setViewportSize(desktop)
    await page.goto('/artykuly?kategoria=ai')
    await expect(page.getByTestId('archive-featured')).toHaveCount(0)
    await expect(page.getByTestId('article-card')).toHaveCount(1)
    await expect(page.getByText('Brak publikacji dla tych filtrów.')).toHaveCount(0)
  })
})
