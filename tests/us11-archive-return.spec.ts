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
import { expect, test, type Page } from '@playwright/test'

test.use({
  javaScriptEnabled: true,
  launchOptions: {
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--disable-http-cache'],
  },
})

const desktop = { width: 1200, height: 820 }
const mobilePortrait = { width: 390, height: 844 }
const mobileLandscape = { width: 844, height: 390 }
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

type PostSpec = {
  slug: string
  category: 'ai' | 'technology' | 'business'
  format: 'explainer' | 'experiment' | 'analysis' | 'guide' | 'essay'
  publishedAt: string
}

function experimentFields(): string {
  return `
  series: 'laboratory',
  experiment: { stage: 'plan', question: 'Pytanie testowe US11?' },`
}

function writeCatalog(postsDir: string, specs: PostSpec[]): void {
  mkdirSync(postsDir, { recursive: true })
  for (const spec of specs) {
    const dir = join(postsDir, spec.slug)
    mkdirSync(dir, { recursive: true })
    copyFileSync(COVER, join(dir, 'okladka.webp'))
    const extra = spec.format === 'experiment' ? experimentFields() : ''
    writeFileSync(
      join(dir, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: 'US11 ${spec.slug}',
  lead: 'Lead US11.',
  author: 'sebastian-zakrzewski',
  category: '${spec.category}',
  format: '${spec.format}',
  publishedAt: '${spec.publishedAt}',${extra}
  cover: { file: 'okladka.webp', alt: 'Okładka US11.' },
}

Treść testowa US11.
`,
      'utf8',
    )
  }
}

function cloneWorkspace(): string {
  const work = mkdtempSync(join(tmpdir(), 'us11-ws-'))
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

async function waitForServer(port: number, child: ChildProcess, probeSlug?: string): Promise<void> {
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
      if (probeSlug && !html.includes(probeSlug)) continue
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
    // nie psuj wyniku testu po udanych asercjach
  }
}

async function waitForArchiveFiltersHydrated(page: Page): Promise<void> {
  await expect(page.getByTestId('archive-filters')).toBeVisible()
  await expect(page.getByText('Ładowanie filtrów…')).toHaveCount(0)
  await expect(page.getByTestId('archive-category-select')).toBeVisible()
}

async function prepareServer(specs: PostSpec[]): Promise<{
  baseURL: string
  specs: PostSpec[]
  cleanup: () => Promise<void>
  port: number
}> {
  const port = await getFreePort()
  const work = cloneWorkspace()
  const postsDir = join(work, 'tests', 'us11-synthetic-posts')
  rmSync(postsDir, { recursive: true, force: true })
  writeCatalog(postsDir, specs)
  buildWorkspace(work, postsDir, port)
  const builtCount = publicSlugCountInBuild(work)
  if (builtCount !== specs.length) {
    throw new Error(`Oczekiwano ${specs.length} publikacji w buildzie, jest ${builtCount}.`)
  }
  const child = startServer(work, port)
  const probeSlug = specs[0]?.slug
  await waitForServer(port, child, probeSlug)
  return {
    baseURL: `http://127.0.0.1:${port}`,
    specs,
    port,
    cleanup: () => stopServerAndRemoveWork(child, work, port),
  }
}

function eightPostSpecs(): PostSpec[] {
  let day = 20
  const next = (): string => {
    const value = `2026-12-${String(day).padStart(2, '0')}`
    day -= 1
    return value
  }
  return Array.from({ length: 8 }, (_, index) => ({
    slug: `us11-post-${String(index + 1).padStart(2, '0')}`,
    category: 'ai' as const,
    format: 'explainer' as const,
    publishedAt: next(),
  }))
}

function sevenFilteredExperimentSpecs(): PostSpec[] {
  let day = 20
  const next = (): string => {
    const value = `2026-12-${String(day).padStart(2, '0')}`
    day -= 1
    return value
  }
  return Array.from({ length: 7 }, (_, index) => ({
    slug: `us11-filter-exp-${String(index + 1).padStart(2, '0')}`,
    category: 'ai' as const,
    format: 'experiment' as const,
    publishedAt: next(),
  }))
}

async function assertCardFocusedAndInViewport(page: Page, slug: string): Promise<void> {
  const card = page.locator(`[data-testid="article-card"][data-slug="${slug}"]`)
  await expect(card).toBeVisible()
  await expect(card).toBeFocused({ timeout: 15_000 })
  await expect(card).toBeInViewport({ timeout: 15_000 })
}

test.describe('US11 · Powrót po lekturze', () => {
  test.describe.configure({ mode: 'serial' })

  test('AC11-P: po doładowaniu ósmej karty — powrót historią z fokusem', async ({ page }) => {
    test.setTimeout(240_000)
    const server = await prepareServer(eightPostSpecs())
    const eighthSlug = server.specs[7]!.slug
    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('article-card')).toHaveCount(7)
      await page.getByRole('link', { name: 'Pokaż więcej' }).click()
      await expect(page).toHaveURL(/widoczne=7/)
      await expect(page.getByTestId('article-card')).toHaveCount(8)

      const slugs = await page
        .getByTestId('article-card')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-slug')))
      expect(new Set(slugs).size).toBe(8)

      const eighth = page.locator(`[data-testid="article-card"][data-slug="${eighthSlug}"]`)
      await eighth.click()
      await expect(page).toHaveURL(new RegExp(`/artykuly/${eighthSlug}`))

      await page.goBack({ waitUntil: 'networkidle' })
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('article-card')).toHaveCount(8)
      const afterSlugs = await page
        .getByTestId('article-card')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-slug')))
      expect(new Set(afterSlugs).size).toBe(8)
      await assertCardFocusedAndInViewport(page, eighthSlug)
    } finally {
      await server.cleanup()
    }
  })

  test('AC11-N: zablokowana pamięć sesji — filtry z URL, brak awarii', async ({ browser }) => {
    test.setTimeout(240_000)
    const server = await prepareServer(sevenFilteredExperimentSpecs())
    const context = await browser.newContext({
      baseURL: server.baseURL,
      javaScriptEnabled: true,
    })
    await context.addInitScript(() => {
      const blocked = {
        get length() {
          throw new DOMException('blocked', 'SecurityError')
        },
        getItem() {
          throw new DOMException('blocked', 'SecurityError')
        },
        setItem() {
          throw new DOMException('blocked', 'SecurityError')
        },
        removeItem() {
          throw new DOMException('blocked', 'SecurityError')
        },
        clear() {
          throw new DOMException('blocked', 'SecurityError')
        },
        key() {
          throw new DOMException('blocked', 'SecurityError')
        },
      }
      Object.defineProperty(window, 'sessionStorage', {
        configurable: true,
        get: () => blocked,
      })
    })
    const page = await context.newPage()
    try {
      await page.setViewportSize(desktop)
      await page.goto('/artykuly?kategoria=ai&format=experiment', { waitUntil: 'networkidle' })
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('archive-category-select')).toHaveValue('ai')
      await expect(page.getByTestId('archive-format-select')).toHaveValue('experiment')
      await expect(page.getByTestId('archive-filter-chip-kategoria')).toBeVisible()
      await expect(page.getByTestId('archive-filter-chip-format')).toBeVisible()
      await expect(page.getByTestId('article-card')).toHaveCount(6)
      await expect(page.getByTestId('archive-listing')).toBeVisible()
    } finally {
      await context.close()
      await server.cleanup()
    }
  })

  test('AC11-B: siódmy wynik po doładowaniu — obrót i powrót', async ({ page }) => {
    test.setTimeout(240_000)
    const server = await prepareServer(sevenFilteredExperimentSpecs())
    const seventhSlug = server.specs[6]!.slug
    try {
      await page.setViewportSize(mobilePortrait)
      await page.goto(`${server.baseURL}/artykuly?kategoria=ai&format=experiment`, {
        waitUntil: 'networkidle',
      })
      await waitForArchiveFiltersHydrated(page)
      await expect(page.getByTestId('article-card')).toHaveCount(6)
      await page.getByRole('link', { name: 'Pokaż więcej' }).click()
      await expect(page).toHaveURL(/widoczne=7/)
      await expect(page.getByTestId('article-card')).toHaveCount(7)

      await page.locator(`[data-testid="article-card"][data-slug="${seventhSlug}"]`).click()
      await expect(page).toHaveURL(new RegExp(`/artykuly/${seventhSlug}`))

      await page.setViewportSize(mobileLandscape)
      await page.goBack({ waitUntil: 'networkidle' })
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('article-card')).toHaveCount(7)
      await assertCardFocusedAndInViewport(page, seventhSlug)
    } finally {
      await server.cleanup()
    }
  })
})
