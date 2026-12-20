import { readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { execSync, spawn, type ChildProcess } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { test, expect } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

test.use({ javaScriptEnabled: true })

const PLAN_SLUG = 'plan-eksperymentu-us19'
const previewToken = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

const METHOD_SNIPPET = 'US19_METODA'
const PROMPT_SNIPPET = 'US19_POLECENIE'
const TRIAL_A_SNIPPET = 'US19_PROBA_A'
const TRIAL_B_SNIPPET = 'US19_PROBA_B'
const SUCCESS_SNIPPET = 'US19_KRYTERIUM'
const DECLARED_RESULT_SNIPPET = 'US19_WYNIK_RZECZYWISY'

async function reservePort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        server.close()
        reject(new Error('Nie udało się zarezerwować portu'))
        return
      }
      const { port } = address
      server.close((error) => {
        if (error) reject(error)
        else resolve(port)
      })
    })
  })
}

function killListenersOnPort(port: number): void {
  try {
    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' })
  } catch {
    // port już wolny
  }
}

async function waitForFreshLabServer(origin: string, attempts = 120): Promise<void> {
  const labUrl = `${origin}/laboratorium`
  const articleUrl = `${origin}${postHref(PLAN_SLUG)}`
  for (let index = 0; index < attempts; index += 1) {
    try {
      const [labResponse, articleResponse] = await Promise.all([fetch(labUrl), fetch(articleUrl)])
      if (!labResponse.ok || !articleResponse.ok) continue
      const [labHtml, articleHtml] = await Promise.all([labResponse.text(), articleResponse.text()])
      if (!labHtml.includes('data-testid="lab-panorama"')) continue
      if (
        !articleHtml.includes(METHOD_SNIPPET) ||
        !articleHtml.includes('data-testid="article-author-portrait"') ||
        !articleHtml.includes('width="56"') ||
        articleHtml.includes('width="600"')
      ) {
        continue
      }
      return
    } catch {
      // serwer jeszcze nie nasłuchuje
    }
    await sleep(500)
  }
  throw new Error(`Serwer nie zwrócił świeżego HTML US19 pod ${origin}`)
}

async function withLabFixture(
  fixtureDir: string,
  run: (origin: string) => Promise<void>,
): Promise<void> {
  const port = await reservePort()
  killListenersOnPort(port)
  const siteUrl = `http://127.0.0.1:${port}`
  const buildEnv = {
    ...process.env,
    SITE_URL: siteUrl,
    CONTENT_POSTS_DIR: fixtureDir,
    CONTENT_TODAY: '2026-12-20',
    PREVIEW_ACCESS_TOKEN: previewToken,
  }
  rmSync('.next', { recursive: true, force: true })
  const repoRoot = process.cwd()
  execSync('node scripts/build-content.mjs && npx next build --webpack', {
    stdio: 'inherit',
    cwd: repoRoot,
    env: buildEnv,
  })
  const planSegment = join(
    repoRoot,
    '.next/server/app/artykuly/plan-eksperymentu-us19.segments/artykuly/$d$slug/__PAGE__.segment.rsc',
  )
  const segmentText = readFileSync(planSegment, 'utf8')
  if (!segmentText.includes('"width":56')) {
    throw new Error(
      `Build w ${repoRoot} nie zawiera portretu 56px (fragm: ${segmentText.slice(0, 200)}…)`,
    )
  }
  const child: ChildProcess = spawn(
    'npm',
    ['run', 'start', '--', '--hostname', '127.0.0.1', `--port`, String(port)],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        SITE_URL: siteUrl,
        CONTENT_TODAY: '2026-12-20',
        PREVIEW_ACCESS_TOKEN: previewToken,
        CONTENT_POSTS_DIR: fixtureDir,
      },
      stdio: 'pipe',
    },
  )
  try {
    const origin = siteUrl
    await waitForFreshLabServer(origin)
    await run(origin)
  } finally {
    child.kill('SIGKILL')
    killListenersOnPort(port)
    await sleep(400)
  }
}

test.describe.configure({ mode: 'serial' })

test.describe('US19 · Plan badania', () => {
  test('AC19-P: z listy Laboratorium plan prowadzi do opisu bez deklarowanych wyników', async ({
    page,
    request,
  }) => {
    await withLabFixture('tests/fixtures/us19-p-posts', async (origin) => {
      await page.goto(`${origin}/laboratorium`)

      await expect(page.getByTestId('lab-featured-status')).toHaveText('Plan eksperymentu')
      const featuredLink = page.getByTestId('lab-featured-link')
      await expect(featuredLink).toHaveText('Zobacz plan')
      const articleHref = postHref(PLAN_SLUG)
      await expect(featuredLink).toHaveAttribute('href', articleHref)

      const featuredCard = page.getByTestId('lab-featured-experiment')
      await expect(featuredCard.getByTestId('lab-featured-question')).toContainText(
        'kalendarzu testowym',
      )

      await featuredLink.click()
      await expect(page).toHaveURL(`${origin}${articleHref}`)
      await expect(page.getByTestId('article-experiment-status')).toHaveText('Plan eksperymentu')
      await expect(page.getByTestId('article-research-question')).toContainText(
        'kalendarzu testowym',
      )
      await expect(page.getByTestId('article-plan-note')).toBeVisible()

      await expect(page.getByRole('heading', { name: 'Jak to sprawdzę?' })).toBeVisible()
      await expect(page.getByText(METHOD_SNIPPET)).toBeVisible()
      await expect(page.getByTestId('experiment-prompt')).toContainText(PROMPT_SNIPPET)
      await expect(page.getByRole('heading', { name: 'Co uznam za sukces?' })).toBeVisible()
      await expect(page.getByText(SUCCESS_SNIPPET)).toBeVisible()

      const htmlResponse = await request.get(`${origin}${articleHref}`)
      const html = await htmlResponse.text()
      expect(html).not.toContain(DECLARED_RESULT_SNIPPET)
      expect(html).not.toContain('Wynik rzeczywisty')
    })
  })

  test('AC19-B: przy 320 px próby A i B są kolejno bez przewijania w poziomie', async ({
    page,
  }) => {
    await withLabFixture('tests/fixtures/us19-p-posts', async (origin) => {
      await page.setViewportSize({ width: 320, height: 720 })
      await page.goto(`${origin}${postHref(PLAN_SLUG)}`, { waitUntil: 'networkidle' })

      const trialA = page.getByTestId('experiment-trial-A')
      const trialB = page.getByTestId('experiment-trial-B')
      await expect(trialA).toContainText(TRIAL_A_SNIPPET)
      await expect(trialB).toContainText(TRIAL_B_SNIPPET)

      const order = await page.getByTestId('experiment-trials').evaluate((node) => {
        const trials = [...node.querySelectorAll('[data-trial-order]')]
        return trials
          .sort(
            (left, right) =>
              Number(left.getAttribute('data-trial-order')) -
              Number(right.getAttribute('data-trial-order')),
          )
          .map((trial) => trial.getAttribute('data-testid'))
      })
      expect(order).toEqual(['experiment-trial-A', 'experiment-trial-B'])

      const layout = await page.evaluate(() => {
        const a = document.querySelector('[data-testid="experiment-trial-A"]')
        const b = document.querySelector('[data-testid="experiment-trial-B"]')
        if (!a || !b) return null
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          aTop: a.getBoundingClientRect().top,
          bTop: b.getBoundingClientRect().top,
        }
      })
      expect(layout).not.toBeNull()
      expect(layout!.scrollWidth).toBeLessThanOrEqual(layout!.innerWidth)
      expect(layout!.aTop).toBeLessThan(layout!.bTop)
    })
  })
})
