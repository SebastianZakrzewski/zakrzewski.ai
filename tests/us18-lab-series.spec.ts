import { execSync, spawn, type ChildProcess } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { test, expect } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

const previewToken = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

function freePort(port: number): void {
  try {
    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' })
  } catch {
    // port już wolny
  }
}

async function waitForFreshLabServer(origin: string, attempts = 120): Promise<void> {
  const url = `${origin}/laboratorium`
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url)
      if (!response.ok) continue
      const html = await response.text()
      if (html.includes('data-testid="lab-panorama"')) return
    } catch {
      // serwer jeszcze nie nasłuchuje
    }
    await sleep(500)
  }
  throw new Error(`Serwer nie zwrócił świeżego HTML Laboratorium pod ${url}`)
}

async function withLabFixture(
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
    await waitForFreshLabServer(origin)
    await run(origin)
  } finally {
    child.kill('SIGKILL')
    freePort(port)
    await sleep(300)
  }
}

test.describe.configure({ mode: 'serial' })

test.describe('US18 · Lista serii (Laboratorium)', () => {
  test('AC18-P: Laboratorium wyróżnia najnowszy eksperyment i listę bez duplikatów', async ({
    page,
  }) => {
    await withLabFixture('tests/fixtures/us18-p-posts', 3211, async (origin) => {
      await page.goto(`${origin}/laboratorium`)

      await expect(page.getByTestId('lab-panorama')).toBeVisible()
      await expect(page.getByTestId('lab-panorama').locator('img')).toHaveAttribute(
        'src',
        /laboratorium-panorama\.svg$/,
      )

      const featured = page.getByTestId('lab-featured-experiment')
      await expect(featured).toHaveAttribute('data-slug', 'eksperyment-najnowszy')
      await expect(page.getByTestId('lab-featured-heading')).toHaveText('Najnowszy eksperyment')
      await expect(page.getByTestId('lab-featured-question')).toContainText('wyróżnieniu')
      await expect(page.getByTestId('lab-featured-status')).toHaveText('Plan eksperymentu')
      await expect(page.getByTestId('lab-featured-minutes')).toContainText('min czytania')

      const link = page.getByTestId('lab-featured-link')
      await expect(link).toHaveText('Zobacz plan')
      await expect(link).toHaveAttribute('href', postHref('eksperyment-najnowszy'))

      const moreCards = page.locator('[data-testid="article-card"]')
      await expect(moreCards).toHaveCount(2)
      const slugs = await moreCards.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-slug')).sort(),
      )
      expect(slugs).toEqual(['analiza-serii', 'eksperyment-starszy'])

      const hrefs = await moreCards.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('data-href')),
      )
      expect(new Set(hrefs).size).toBe(hrefs.length)
      expect(hrefs).not.toContain(postHref('eksperyment-najnowszy'))
    })
  })

  test('AC18-N: tylko analizy — brak wyróżnienia i etykiet eksperymentu', async ({ page }) => {
    await withLabFixture('tests/fixtures/us18-n-posts', 3212, async (origin) => {
      await page.goto(`${origin}/laboratorium`)

      await expect(page.getByTestId('lab-featured-heading')).toHaveCount(0)
      await expect(page.getByTestId('lab-featured-experiment')).toHaveCount(0)
      await expect(page.getByTestId('lab-more-heading')).toHaveCount(0)
      await expect(page.getByText('Plan eksperymentu')).toHaveCount(0)

      const cards = page.getByTestId('article-card')
      await expect(cards).toHaveCount(2)
      await expect(cards.nth(0)).toContainText('Analiza ·')
      await expect(cards.nth(1)).toContainText('Analiza ·')
      await expect(cards.nth(0)).not.toContainText('Eksperyment ·')
      await expect(cards.nth(1)).not.toContainText('Eksperyment ·')
    })
  })

  test('AC18-B: jeden plan na widoku mobilnym bez pustego Więcej', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await withLabFixture('tests/fixtures/us18-b-posts', 3213, async (origin) => {
      await page.goto(`${origin}/laboratorium`)

      const featured = page.getByTestId('lab-featured-experiment')
      await expect(featured).toBeVisible()
      await expect(featured).toHaveAttribute('data-slug', 'jedyny-plan-eksperymentu')

      const link = page.getByTestId('lab-featured-link')
      await expect(link).toBeVisible()
      await expect(link).toHaveAttribute('href', postHref('jedyny-plan-eksperymentu'))

      await expect(page.getByTestId('lab-more-section')).toHaveCount(0)
      await expect(page.getByTestId('lab-more-heading')).toHaveCount(0)
      await expect(page.getByTestId('article-card')).toHaveCount(0)
    })
  })
})
