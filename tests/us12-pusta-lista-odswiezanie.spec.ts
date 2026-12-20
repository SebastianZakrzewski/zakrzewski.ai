import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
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

type PostSpec = {
  slug: string
  category: 'ai' | 'technology' | 'business'
  format: 'explainer' | 'experiment' | 'analysis' | 'guide' | 'essay'
  publishedAt: string
}

type Gate = { release: () => void; promise: Promise<void> }

function createGate(): Gate {
  let release!: () => void
  const promise = new Promise<void>((resolve) => {
    release = resolve
  })
  return { release, promise }
}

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

function writeCatalog(postsDir: string, specs: PostSpec[]): void {
  mkdirSync(postsDir, { recursive: true })
  for (const spec of specs) {
    const dir = join(postsDir, spec.slug)
    mkdirSync(dir, { recursive: true })
    copyFileSync(COVER, join(dir, 'okladka.webp'))
    const extra =
      spec.format === 'experiment'
        ? `\n  series: 'laboratory',\n  experiment: { stage: 'plan', question: 'US12?' },`
        : ''
    writeFileSync(
      join(dir, 'index.mdx'),
      `export const post = {
  status: 'published',
  title: 'US12 ${spec.slug}',
  lead: 'Lead US12.',
  author: 'sebastian-zakrzewski',
  category: '${spec.category}',
  format: '${spec.format}',
  publishedAt: '${spec.publishedAt}',${extra}
  cover: { file: 'okladka.webp', alt: 'Okładka US12.' },
}

Treść testowa US12.
`,
      'utf8',
    )
  }
}

function cloneWorkspace(): string {
  const work = mkdtempSync(join(tmpdir(), 'us12-ws-'))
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

async function waitForServer(port: number, child: ChildProcess, probeSlug?: string): Promise<void> {
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Serwer zakończył się z kodem ${child.exitCode}`)
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/artykuly`)
      if (!response.ok) continue
      const html = await response.text()
      if (probeSlug && !html.includes(probeSlug)) continue
      return
    } catch {
      // retry
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Serwer na porcie ${port} nie wystartował.`)
}

async function releasePort(port: number): Promise<void> {
  try {
    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' })
  } catch {
    // port wolny
  }
  await new Promise((resolve) => setTimeout(resolve, 400))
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
    // ignore
  }
}

async function prepareServer(specs: PostSpec[]): Promise<{
  baseURL: string
  port: number
  cleanup: () => Promise<void>
}> {
  const port = await getFreePort()
  const work = cloneWorkspace()
  const postsDir = join(work, 'tests', 'us12-synthetic-posts')
  rmSync(postsDir, { recursive: true, force: true })
  writeCatalog(postsDir, specs)
  buildWorkspace(work, postsDir, port)
  const child = startServer(work, port)
  await waitForServer(port, child, specs[0]?.slug)
  return {
    baseURL: `http://127.0.0.1:${port}`,
    port,
    cleanup: () => stopServerAndRemoveWork(child, work, port),
  }
}

async function waitForArchiveReady(page: Page): Promise<void> {
  await expect(page.getByTestId('archive-filters')).toBeVisible()
  await expect(page.getByText('Ładowanie filtrów…')).toHaveCount(0)
  await expect(page.getByTestId('archive-list-region')).toBeVisible()
}

function ac12PositiveSpecs(): PostSpec[] {
  return [
    {
      slug: 'us12-ai-exp',
      category: 'ai',
      format: 'experiment',
      publishedAt: '2026-12-20',
    },
    {
      slug: 'us12-ai-expl',
      category: 'ai',
      format: 'explainer',
      publishedAt: '2026-12-19',
    },
    {
      slug: 'us12-biz-essay',
      category: 'business',
      format: 'essay',
      publishedAt: '2026-12-18',
    },
  ]
}

function ac12BorderSpecs(): PostSpec[] {
  let day = 20
  const next = (): string => {
    const value = `2026-12-${String(day).padStart(2, '0')}`
    day -= 1
    return value
  }
  const specs: PostSpec[] = []
  for (let index = 0; index < 4; index += 1) {
    specs.push({
      slug: `us12-border-exp-${index + 1}`,
      category: 'ai',
      format: 'experiment',
      publishedAt: next(),
    })
  }
  for (let index = 0; index < 3; index += 1) {
    specs.push({
      slug: `us12-border-expl-${index + 1}`,
      category: 'ai',
      format: 'explainer',
      publishedAt: next(),
    })
  }
  return specs
}

test.describe('US12 · Pusta lista i odświeżanie', () => {
  test('SSR: pusty filtr zawiera komunikat bez JavaScript', async ({ browser }) => {
    test.setTimeout(180_000)
    const server = await prepareServer(ac12PositiveSpecs())
    try {
      const context = await browser.newContext({
        javaScriptEnabled: false,
        viewport: desktop,
      })
      const page = await context.newPage()
      await page.goto(`${server.baseURL}/artykuly?kategoria=business&format=experiment`, {
        waitUntil: 'domcontentloaded',
      })
      const html = await page.content()
      expect(html).toContain('Brak publikacji dla tych filtrów.')
      expect(html).toContain('data-testid="archive-filtered-empty"')
      await context.close()
    } finally {
      await server.cleanup()
    }
  })

  test('AC12-P: brak wspólnych wyników — wyczyść filtry przywraca wyróżnienie i liczbę', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const server = await prepareServer(ac12PositiveSpecs())
    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly?kategoria=business&format=experiment`, {
        waitUntil: 'networkidle',
      })
      await waitForArchiveReady(page)
      await expect(page.getByTestId('archive-filtered-empty')).toBeVisible()
      await expect(page.getByTestId('archive-clear-filters')).toBeVisible()

      await page.getByTestId('archive-clear-filters').click()
      await expect(page).toHaveURL(`${server.baseURL}/artykuly`)
      await waitForArchiveReady(page)
      await expect(page.getByTestId('archive-featured')).toBeVisible()
      await expect(page.getByTestId('archive-active-filters')).toHaveCount(0)
      await expect(page.getByTestId('article-card')).toHaveCount(3)
    } finally {
      await server.cleanup()
    }
  })

  test('AC12-N: awaria listy — ponowienie ogłasza liczbę i zachowuje filtry', async ({ page }) => {
    test.setTimeout(180_000)
    const server = await prepareServer(ac12PositiveSpecs())
    let attempts = 0

    await page.route('**/api/archive/list**', async (route) => {
      attempts += 1
      if (attempts === 1) {
        await route.abort('failed')
        return
      }
      await route.continue()
    })

    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
      await waitForArchiveReady(page)
      await page.getByTestId('archive-category-select').selectOption('ai')
      await page.getByTestId('archive-format-select').selectOption('experiment')

      const error = page.getByTestId('archive-error')
      await expect(error).toBeVisible()
      await expect(error).toHaveAttribute('role', 'alert')
      await expect(page.getByTestId('archive-category-select')).toHaveValue('ai')
      await expect(page.getByTestId('archive-format-select')).toHaveValue('experiment')

      await page.getByTestId('archive-retry').click()
      await expect(error).toHaveCount(0)
      await expect(page.getByTestId('article-card')).toHaveCount(1)
      await expect(page.getByTestId('archive-result-count')).toHaveText('1 publikacja')
      await expect(page.locator('[data-testid="archive-status"]')).toContainText(
        'Lista została zaktualizowana',
      )
    } finally {
      await page.unroute('**/api/archive/list**')
      await server.cleanup()
    }
  })

  test('AC12-B: opóźnione odpowiedzi — szkielet tylko na start, lista zostaje przy odświeżaniu', async ({
    page,
  }) => {
    test.setTimeout(240_000)
    const server = await prepareServer(ac12BorderSpecs())
    const gates = new Map<string, Gate[]>()

    await page.route('**/api/archive/list**', async (route) => {
      const url = new URL(route.request().url())
      const key = `${url.searchParams.get('kategoria') ?? ''}|${url.searchParams.get('format') ?? ''}`
      const gate = createGate()
      const queue = gates.get(key) ?? []
      queue.push(gate)
      gates.set(key, queue)
      await gate.promise
      await route.continue()
    })

    try {
      await page.setViewportSize(desktop)
      await page.goto(`${server.baseURL}/artykuly?kategoria=business&format=experiment`, {
        waitUntil: 'domcontentloaded',
      })
      await waitForArchiveReady(page)

      const region = page.getByTestId('archive-list-region')
      await expect(region).toHaveAttribute('data-phase', 'ready')
      await expect(page.getByTestId('archive-filtered-empty')).toBeVisible()
      await expect(page.getByTestId('archive-skeleton')).toHaveCount(0)
      expect(gates.get('business|experiment') ?? []).toHaveLength(0)

      await page.unroute('**/api/archive/list**')
      await page.route('**/api/archive/list**', async (route) => {
        const url = new URL(route.request().url())
        const format = url.searchParams.get('format') ?? ''
        if (format === 'experiment') {
          await new Promise((resolve) => setTimeout(resolve, 2_500))
        }
        await route.continue()
      })

      await page.goto(`${server.baseURL}/artykuly`, { waitUntil: 'networkidle' })
      await waitForArchiveReady(page)
      await expect(page.getByTestId('archive-featured')).toBeVisible()

      const baselineCards = await page.getByTestId('article-card').count()

      await page.getByTestId('archive-category-select').selectOption('ai')
      await page.getByTestId('archive-format-select').selectOption('experiment')

      await expect(page.getByTestId('archive-status')).toContainText('Aktualizuję listę')
      await expect(page.getByTestId('archive-skeleton')).toHaveCount(0)
      const duringRefreshCount = await page.getByTestId('article-card').count()
      expect(duringRefreshCount).toBeGreaterThanOrEqual(baselineCards - 1)
      expect(duringRefreshCount).toBeGreaterThan(0)

      await page.getByTestId('archive-format-select').selectOption('explainer')
      await expect(page.getByTestId('archive-format-select')).toHaveValue('explainer')
      await expect.poll(async () => page.getByTestId('article-card').count()).toBe(3)
      await expect(page.getByTestId('archive-list-region')).toHaveAttribute('data-phase', 'ready')

      await page.waitForTimeout(3_500)
      await expect(page.getByTestId('archive-format-select')).toHaveValue('explainer')
      await expect(page.getByTestId('article-card')).toHaveCount(3)
      await expect(page.getByTestId('archive-skeleton')).toHaveCount(0)
    } finally {
      await page.unroute('**/api/archive/list**')
      await server.cleanup()
    }
  })
})
