import { execSync, spawn, type ChildProcess } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { test, expect } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

const SLUG = 'eksperyment-kanalowy'
const previewToken = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

function freePort(port: number): void {
  try {
    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' })
  } catch {
    // port już wolny
  }
}

async function waitForServer(
  origin: string,
  path: string,
  marker: string,
  attempts = 120,
): Promise<void> {
  const url = `${origin}${path}`
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url)
      if (!response.ok) continue
      const html = await response.text()
      if (html.includes(marker)) return
    } catch {
      // serwer jeszcze nie nasłuchuje
    }
    await sleep(500)
  }
  throw new Error(`Serwer nie zwrócił oczekiwanego markera pod ${url}`)
}

async function withPostsFixture(
  fixtureDir: string,
  port: number,
  run: (origin: string) => Promise<void>,
): Promise<void> {
  const buildEnv = {
    ...process.env,
    CONTENT_POSTS_DIR: fixtureDir,
    CONTENT_TODAY: '2026-12-20',
    PREVIEW_ACCESS_TOKEN: previewToken,
  }
  freePort(port)
  execSync('node scripts/build-content.mjs && npx next build --webpack', {
    stdio: 'inherit',
    cwd: process.cwd(),
    env: buildEnv,
  })
  const child: ChildProcess = spawn(
    'npm',
    ['run', 'start', '--', '--hostname', '127.0.0.1', `--port`, String(port)],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        SITE_URL: `http://127.0.0.1:${port}`,
        CONTENT_TODAY: '2026-12-20',
        PREVIEW_ACCESS_TOKEN: previewToken,
        CONTENT_POSTS_DIR: fixtureDir,
      },
      stdio: 'pipe',
    },
  )
  try {
    const origin = `http://127.0.0.1:${port}`
    await waitForServer(origin, '/laboratorium', 'data-testid="lab-featured-experiment"')
    await run(origin)
  } finally {
    child.kill('SIGKILL')
    freePort(port)
    await sleep(300)
  }
}

test.describe.configure({ mode: 'serial' })

test.describe('US20 · Aktualizacja wyników', () => {
  test('AC20-P: wyniki pokazują porównanie, metadane i CTA Zobacz wyniki', async ({
    page,
    request,
  }) => {
    await withPostsFixture('tests/fixtures/us20-results-posts', 3220, async (origin) => {
      const href = `${origin}${postHref(SLUG)}`

      await page.goto(`${origin}/laboratorium`)
      await expect(page.getByTestId('lab-featured-status')).toHaveText('Wyniki eksperymentu')
      await expect(page.getByTestId('lab-featured-link')).toHaveText('Zobacz wyniki')
      await expect(page.getByTestId('lab-featured-link')).toHaveAttribute('href', postHref(SLUG))

      await page.goto(href)
      await expect(page.getByTestId('article-experiment-status')).toHaveText('Wyniki eksperymentu')
      await expect(page.getByTestId('experiment-comparison')).toBeVisible()
      await expect(page.getByTestId('experiment-expected')).toContainText('kalendarza')
      await expect(page.getByTestId('experiment-observed')).toContainText('warunku B')
      await expect(page.getByTestId('article-experiment-observations')).toBeVisible()
      await expect(page.getByTestId('article-experiment-limitations')).toBeVisible()
      await expect(page.getByTestId('article-experiment-conclusions')).toBeVisible()
      await expect(page.getByTestId('article-published-date')).toContainText('2026')
      await expect(page.getByTestId('article-updated-date')).toBeVisible()

      const response = await request.get(href)
      expect(response.status()).toBe(200)
      const html = await response.text()
      expect(html).toContain('data-testid="experiment-comparison"')
      expect(html).toContain('Wyniki eksperymentu')
    })
  })

  test('AC20-B: ten sam slug występuje raz w archiwum, Laboratorium i RSS', async ({
    page,
    request,
  }) => {
    await withPostsFixture('tests/fixtures/us20-results-posts', 3221, async (origin) => {
      const archiveHtml = await (await request.get(`${origin}/artykuly`)).text()
      expect(archiveHtml.split(`data-slug="${SLUG}"`).length - 1).toBe(1)
      expect(archiveHtml).toContain('Wyniki eksperymentu')

      await page.goto(`${origin}/laboratorium`)
      await expect(page.getByTestId('lab-featured-experiment')).toHaveAttribute('data-slug', SLUG)
      await expect(page.getByTestId('lab-featured-experiment')).toHaveCount(1)
      await expect(
        page.getByTestId('article-card').filter({ has: page.locator(`[data-slug="${SLUG}"]`) }),
      ).toHaveCount(0)

      const rss = await request.get(`${origin}/rss.xml`)
      expect(rss.status()).toBe(200)
      const xml = await rss.text()
      const href = postHref(SLUG)
      expect(xml.split(href).length - 1).toBe(1)
      expect(xml).toContain('tag:zakrzewski.ai,2026-12:eksperyment-kanalowy')
    })
  })
})
