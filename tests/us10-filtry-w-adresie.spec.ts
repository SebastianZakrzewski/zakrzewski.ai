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
  experiment: { stage: 'plan', question: 'Pytanie testowe US10?' },`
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
  title: 'US10 ${spec.slug}',
  lead: 'Lead US10.',
  author: 'sebastian-zakrzewski',
  category: '${spec.category}',
  format: '${spec.format}',
  publishedAt: '${spec.publishedAt}',${extra}
  cover: { file: 'okladka.webp', alt: 'Okładka US10.' },
}

Treść testowa US10.
`,
      'utf8',
    )
  }
}

function cloneWorkspace(): string {
  const work = mkdtempSync(join(tmpdir(), 'us10-ws-'))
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

async function assertArchiveShowMoreLink(port: number): Promise<void> {
  const html = await (await fetch(`http://127.0.0.1:${port}/artykuly`)).text()
  if (!html.includes('data-testid="archive-show-more"')) {
    return
  }
  if (!/<a[^>]+data-testid="archive-show-more"/.test(html)) {
    throw new Error(`Izolowany serwer na porcie ${port} nie zwraca linku „Pokaż więcej”.`)
  }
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

async function chooseArchiveSelect(page: Page, testId: string, value: string): Promise<void> {
  await page.getByTestId(testId).selectOption(value)
}

async function prepareServer(specs: PostSpec[]): Promise<{
  baseURL: string
  specs: PostSpec[]
  cleanup: () => Promise<void>
  port: number
}> {
  const port = await getFreePort()
  const work = cloneWorkspace()
  const postsDir = join(work, 'tests', 'us10-synthetic-posts')
  rmSync(postsDir, { recursive: true, force: true })
  writeCatalog(postsDir, specs)
  buildWorkspace(work, postsDir, port)
  const builtCount = publicSlugCountInBuild(work)
  if (builtCount !== specs.length) {
    throw new Error(`Oczekiwano ${specs.length} publikacji w buildzie, jest ${builtCount}.`)
  }
  const buildId = readFileSync(join(work, '.next/BUILD_ID'), 'utf8').trim()
  const child = startServer(work, port)
  const probeSlug = specs[0]?.slug
  await waitForServer(port, child, probeSlug)
  await assertArchiveShowMoreLink(port)
  const chipProbe = await (
    await fetch(`http://127.0.0.1:${port}/artykuly?kategoria=ai&format=experiment`)
  ).text()
  if (!chipProbe.includes(buildId)) {
    throw new Error(`Serwer na porcie ${port} nie serwuje świeżego buildu (${buildId}).`)
  }
  const chipMatch = chipProbe.match(
    /<(a|button)[^>]*data-testid="archive-filter-remove-format"[^>]*>/,
  )
  if (!chipMatch || chipMatch[1] !== 'a') {
    throw new Error(`Chip usuwania formatu musi być linkiem <a>, jest: ${chipMatch?.[0] ?? 'brak'}`)
  }
  return {
    baseURL: `http://127.0.0.1:${port}`,
    specs,
    port,
    cleanup: () => stopServerAndRemoveWork(child, work, port),
  }
}

function ac10PositiveSpecs(): PostSpec[] {
  let day = 20
  const next = (): string => {
    const value = `2026-12-${String(day).padStart(2, '0')}`
    day -= 1
    return value
  }
  const specs: PostSpec[] = []
  for (let index = 0; index < 3; index += 1) {
    specs.push({
      slug: `us10-ai-exp-${index + 1}`,
      category: 'ai',
      format: 'experiment',
      publishedAt: next(),
    })
  }
  for (let index = 0; index < 2; index += 1) {
    specs.push({
      slug: `us10-ai-expl-${index + 1}`,
      category: 'ai',
      format: 'explainer',
      publishedAt: next(),
    })
  }
  specs.push({
    slug: 'us10-biz-exp-1',
    category: 'business',
    format: 'experiment',
    publishedAt: next(),
  })
  return specs
}

function ac10BorderSpecs(): PostSpec[] {
  let day = 20
  const next = (): string => {
    const value = `2026-12-${String(day).padStart(2, '0')}`
    day -= 1
    return value
  }
  const specs: PostSpec[] = []
  for (let index = 0; index < 8; index += 1) {
    specs.push({
      slug: `us10-border-exp-${String(index + 1).padStart(2, '0')}`,
      category: 'ai',
      format: 'experiment',
      publishedAt: next(),
    })
  }
  for (let index = 0; index < 4; index += 1) {
    specs.push({
      slug: `us10-border-expl-${String(index + 1).padStart(2, '0')}`,
      category: 'ai',
      format: 'explainer',
      publishedAt: next(),
    })
  }
  return specs
}

test.describe('US10 · Filtry w adresie', () => {
  test.describe.configure({ mode: 'serial' })

  test('AC10-P: skopiowany URL z AI i Eksperyment — lista bez wyróżnienia', async ({
    browser,
    page,
  }) => {
    test.setTimeout(180_000)
    const server = await prepareServer(ac10PositiveSpecs())
    try {
      const sharedPath = '/artykuly?kategoria=ai&format=experiment'
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}${sharedPath}`, { waitUntil: 'networkidle' })
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('archive-filter-chip-kategoria')).toContainText('AI')
      await expect(page.getByTestId('archive-filter-chip-format')).toContainText('Eksperyment')
      await expect(page.getByTestId('archive-result-count')).toHaveText('3 publikacje')
      await expect(page.getByTestId('archive-featured')).toHaveCount(0)
      await expect(page.getByTestId('article-card')).toHaveCount(3)

      const visitorContext = await browser.newContext({
        baseURL: server.baseURL,
        javaScriptEnabled: true,
        viewport: desktop,
      })
      const visitor = await visitorContext.newPage()
      await visitor.goto(sharedPath, { waitUntil: 'domcontentloaded' })
      await expect(visitor.getByTestId('archive-category-select')).toHaveValue('ai')
      await expect(visitor.getByTestId('archive-format-select')).toHaveValue('experiment')
      await expect(visitor.getByTestId('archive-result-count')).toHaveText('3 publikacje')
      await expect(visitor.getByTestId('archive-featured')).toHaveCount(0)
      await expect(visitor.getByTestId('article-card')).toHaveCount(3)
      await visitorContext.close()
    } finally {
      await server.cleanup()
    }
  })

  test('AC10-P: wybór AI i Eksperyment w UI ustawia adres', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize(desktop)
    await page.goto('/artykuly', { waitUntil: 'networkidle' })
    await waitForArchiveFiltersHydrated(page)
    await chooseArchiveSelect(page, 'archive-category-select', 'ai')
    await expect(page).toHaveURL(/kategoria=ai/)
    await chooseArchiveSelect(page, 'archive-format-select', 'experiment')
    await expect(page).toHaveURL(/kategoria=ai.*format=experiment|format=experiment.*kategoria=ai/)
    await expect(page.getByTestId('archive-filter-chip-kategoria')).toContainText('AI')
    await expect(page.getByTestId('archive-filter-chip-format')).toContainText('Eksperyment')
    await expect(page.getByTestId('archive-featured')).toHaveCount(0)
  })

  test('AC10-N: nieznana kategoria — format nadal działa', async ({ page }) => {
    test.setTimeout(180_000)
    const server = await prepareServer(ac10PositiveSpecs())
    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly?kategoria=nieznana&format=experiment`, {
        waitUntil: 'networkidle',
      })
      await page.reload({ waitUntil: 'networkidle' })
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('archive-category-select')).toHaveValue('')
      await expect(page.getByTestId('archive-format-select')).toHaveValue('experiment')
      await expect(page.getByTestId('archive-filter-chip-kategoria')).toHaveCount(0)
      await expect(page.getByTestId('archive-filter-chip-format')).toBeVisible()
      await expect(page.getByTestId('archive-result-count')).toHaveText('4 publikacje')
      await expect(page.getByTestId('article-card')).toHaveCount(4)
    } finally {
      await server.cleanup()
    }
  })

  test('AC10-B: usuwanie filtrów resetuje porcję i przywraca wyróżnienie', async ({ browser }) => {
    test.setTimeout(240_000)
    const context = await browser.newContext({
      javaScriptEnabled: true,
      serviceWorkers: 'block',
    })
    const page = await context.newPage()
    const server = await prepareServer(ac10BorderSpecs())
    const intersectionSlugs = server.specs
      .filter((spec) => spec.format === 'experiment')
      .map((spec) => spec.slug)
    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly?kategoria=ai&format=experiment`, {
        waitUntil: 'networkidle',
      })
      await expect(page).toHaveURL(new RegExp(`127\\.0\\.0\\.1:${server.port}/artykuly`))
      await waitForArchiveFiltersHydrated(page)

      await expect(page.getByTestId('article-card')).toHaveCount(6)
      const showMore = page.getByRole('link', { name: 'Pokaż więcej' })
      await showMore.scrollIntoViewIfNeeded()
      await showMore.click()
      await expect(page).toHaveURL(/widoczne=8/)
      await expect(page.getByTestId('article-card')).toHaveCount(8)
      await expect(page.getByTestId('archive-show-more')).toHaveCount(0)
      await waitForArchiveFiltersHydrated(page)

      await page.getByTestId('archive-filter-remove-format').click()
      await expect(page).toHaveURL(`${server.baseURL}/artykuly?kategoria=ai`, { timeout: 30_000 })
      await waitForArchiveFiltersHydrated(page)
      await expect(page.getByTestId('archive-filter-chip-format')).toHaveCount(0)
      await expect(page.getByTestId('archive-filter-chip-kategoria')).toBeVisible()
      await expect(page.getByTestId('article-card')).toHaveCount(6)
      await expect(page.getByTestId('archive-show-more')).toBeVisible()

      await waitForArchiveFiltersHydrated(page)
      await page.getByTestId('archive-filter-remove-kategoria').click()
      await expect(page).toHaveURL(`${server.baseURL}/artykuly`, { timeout: 30_000 })
      await waitForArchiveFiltersHydrated(page)
      await expect(page.getByTestId('archive-active-filters')).toHaveCount(0)
      await expect(page.getByTestId('archive-featured')).toBeVisible()
      await expect(page.getByTestId('archive-category-select')).toBeFocused()

      const slugs = await page
        .getByTestId('article-card')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-slug')))
      expect(slugs[0]).toBe(intersectionSlugs[0])
    } finally {
      await context.close()
      await server.cleanup()
    }
  })
})
