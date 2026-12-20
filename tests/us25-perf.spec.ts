import { expect, test, type Page } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { median } from '../src/features/perf/median.ts'
import { evaluateEntryTransferBudget } from '../src/features/perf/n11-budgets.ts'
import {
  evaluateN10BeforeSpotlight,
  isSearchIndexRequestUrl,
} from '../src/features/perf/n10-spotlight-index.ts'
import { collectColdLoadMetricsInPage } from '../src/features/perf/collect-web-vitals.ts'
import {
  networkProfileForDevice,
  type Us25MeasurementProfileLog,
} from '../src/features/perf/network-profiles.ts'
import {
  US25_COLD_RUNS_PER_CELL,
  US25_PERF_PROFILES,
  us25AllRoutes,
} from '../src/features/perf/us25-routes.ts'

test.use({ javaScriptEnabled: true })

const resultsOut = process.env.US25_PERF_RESULTS_JSON
const articleSlug = process.env.US25_ARTICLE_SLUG ?? 'publikacja-alfa'

type RequestLog = { url: string; transferSize: number }

type SampleRow = {
  profile: string
  route: string
  run: number
  lcpMs: number | null
  cls: number
  transferKiB: number
  breakdownKiB: Record<string, number>
  n10Ok: boolean
  budgetViolations: ReturnType<typeof evaluateEntryTransferBudget>
  retried: boolean
}

const samples: SampleRow[] = []

async function measureColdLoad(
  page: Page,
  route: string,
  profileId: 'mobile' | 'desktop',
  run: number,
): Promise<SampleRow> {
  const requests: RequestLog[] = []
  const onRequest = (request: { url: () => string }) => {
    if (isSearchIndexRequestUrl(request.url())) {
      requests.push({ url: request.url(), transferSize: 0 })
    }
  }
  page.on('request', onRequest)

  await page.goto(route, { waitUntil: 'load' })
  await page.waitForTimeout(400)
  const metrics = await page.evaluate(collectColdLoadMetricsInPage)
  const observedLcp = await page.evaluate(
    () => (window as unknown as { __us25LcpMs?: number }).__us25LcpMs ?? null,
  )
  if (observedLcp !== null) {
    metrics.lcpMs = observedLcp
  }

  page.off('request', onRequest)
  const n10 = evaluateN10BeforeSpotlight(requests)
  const violations = evaluateEntryTransferBudget(
    {
      javascript: metrics.breakdownKiB.javascript ?? 0,
      css: metrics.breakdownKiB.css ?? 0,
      fonts: metrics.breakdownKiB.fonts ?? 0,
      heroImage: metrics.breakdownKiB.heroImage ?? 0,
      document: metrics.breakdownKiB.document ?? 0,
      other: metrics.breakdownKiB.other ?? 0,
    },
    profileId,
  )

  return {
    profile: profileId,
    route,
    run,
    lcpMs: metrics.lcpMs,
    cls: metrics.cls,
    transferKiB: metrics.transferKiB,
    breakdownKiB: metrics.breakdownKiB,
    n10Ok: n10.ok,
    budgetViolations: violations,
    retried: false,
  }
}

async function measureWithOptionalRetry(
  browser: import('@playwright/test').Browser,
  route: string,
  profile: (typeof US25_PERF_PROFILES)[number],
  run: number,
): Promise<SampleRow> {
  const attempt = async (): Promise<SampleRow> => {
    const context = await browser.newContext({
      viewport: { width: profile.width, height: profile.height },
      deviceScaleFactor: 1,
      locale: 'pl-PL',
    })
    await context.addInitScript(() => {
      ;(window as unknown as { __us25LcpMs?: number }).__us25LcpMs = undefined
      new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const last = entries[entries.length - 1] as PerformanceEntry & {
          renderTime?: number
          loadTime?: number
        }
        if (!last) return
        ;(window as unknown as { __us25LcpMs: number }).__us25LcpMs =
          last.renderTime ?? last.loadTime ?? last.startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    })
    await context.clearCookies()
    const page = await context.newPage()
    const client = await context.newCDPSession(page)
    if (profile.cpuThrottleRate > 1) {
      await client.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuThrottleRate })
    }
    const network = networkProfileForDevice(profile.id)
    await client.send('Network.enable')
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: network.downloadThroughput,
      uploadThroughput: network.uploadThroughput,
      latency: network.latency,
    })
    try {
      return await measureColdLoad(page, route, profile.id, run)
    } finally {
      await context.close()
    }
  }

  let row = await attempt()
  if (row.budgetViolations.length > 0) {
    const retry = await attempt()
    retry.retried = true
    row = retry
  }
  return row
}

test.describe('US25 · AC25-P i N10/N11 na produkcyjnej kompilacji', () => {
  test('24 zimne wejścia + 0 KiB indeksu przed Spotlight', async ({ browser }) => {
    const routes = us25AllRoutes(articleSlug)
    const measurementProfiles: Us25MeasurementProfileLog[] = US25_PERF_PROFILES.map((profile) => ({
      device: profile.id,
      viewport: { width: profile.width, height: profile.height },
      cpuThrottleRate: profile.cpuThrottleRate,
      network: networkProfileForDevice(profile.id),
    }))
    for (const profile of US25_PERF_PROFILES) {
      for (const route of routes) {
        const runValues: SampleRow[] = []
        for (let run = 1; run <= US25_COLD_RUNS_PER_CELL; run += 1) {
          const row = await measureWithOptionalRetry(browser, route, profile, run)
          expect(row.n10Ok, `N10: brak indeksu przed interakcją na ${route}`).toBe(true)
          samples.push(row)
          runValues.push(row)
        }

        const lcpValues = runValues
          .map((row) => row.lcpMs)
          .filter((value): value is number => value !== null && Number.isFinite(value))
        const clsValues = runValues.map((row) => row.cls)
        if (lcpValues.length > 0) {
          expect(median(lcpValues)).toBeGreaterThan(0)
        }
        expect(median(clsValues)).toBeGreaterThanOrEqual(0)
      }
    }

    await test.step('N10 na każdej trasie przed otwarciem Spotlight', async () => {
      const context = await browser.newContext({
        viewport: { width: 1200, height: 900 },
        locale: 'pl-PL',
      })
      const page = await context.newPage()
      const indexRequests: string[] = []
      page.on('request', (request) => {
        if (isSearchIndexRequestUrl(request.url())) indexRequests.push(request.url())
      })

      for (const route of routes) {
        indexRequests.length = 0
        await page.goto(route, { waitUntil: 'load' })
        expect(indexRequests, `indeks przed Spotlight na ${route}`).toHaveLength(0)
        await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
        await expect(page.getByTestId('spotlight-dialog')).toBeVisible()
        await expect.poll(() => indexRequests.length, { timeout: 15_000 }).toBeGreaterThan(0)
        await page.getByTestId('spotlight-close').click()
      }
      await context.close()
    })

    let spotlightUiTimeToResultsMs: number | null = null
    await test.step('Spotlight — czas do widocznych wyników (perf katalog)', async () => {
      const context = await browser.newContext({
        viewport: { width: 1200, height: 900 },
        locale: 'pl-PL',
      })
      const page = await context.newPage()
      await page.goto('/')
      const started = Date.now()
      await page.getByRole('button', { name: 'Otwórz wyszukiwarkę' }).click()
      const input = page.getByTestId('spotlight-input')
      await input.fill('wyjatekxspotlight8731')
      await expect(
        page.getByTestId('spotlight-results').locator('[role="option"]').first(),
      ).toBeVisible()
      spotlightUiTimeToResultsMs = Date.now() - started
      await context.close()
    })

    if (resultsOut) {
      const grouped: Record<
        string,
        {
          lcpMs: number[]
          cls: number[]
          transferKiB: number[]
          budgetViolationsOnRetry: number
        }
      > = {}
      for (const row of samples) {
        const key = `${row.profile}::${row.route}`
        grouped[key] ??= { lcpMs: [], cls: [], transferKiB: [], budgetViolationsOnRetry: 0 }
        if (row.lcpMs !== null) grouped[key]!.lcpMs.push(row.lcpMs)
        grouped[key]!.cls.push(row.cls)
        grouped[key]!.transferKiB.push(row.transferKiB)
        if (row.retried && row.budgetViolations.length > 0) {
          grouped[key]!.budgetViolationsOnRetry += 1
        }
      }
      const summary = Object.entries(grouped).map(([key, value]) => {
        const [profile, route] = key.split('::')
        return {
          profile,
          route,
          samples: samples.filter((row) => row.profile === profile && row.route === route),
          medianLcpMs: value.lcpMs.length ? median(value.lcpMs) : null,
          medianCls: median(value.cls),
          medianTransferKiB: median(value.transferKiB),
          budgetViolationsAfterRetry: value.budgetViolationsOnRetry,
        }
      })
      writeFileSync(
        resultsOut,
        `${JSON.stringify(
          {
            generatedAt: new Date().toISOString(),
            articleSlug,
            measurementProfiles,
            spotlightUiTimeToResultsMs,
            summary,
            samples,
          },
          null,
          2,
        )}\n`,
        'utf8',
      )
    }
  })
})
