import { describe, expect, it } from 'vitest'
import {
  loadMonitoringConfig,
  assertCostAlertRecipientConfigured,
  evaluatePageProbe,
  evaluateSyntheticProbe,
  recordProbeGap,
  computeAvailabilityMetrics,
  createAlertStateMachine,
  runSyntheticProbe,
  runUs30AlarmDrill,
  createProbeSiteServer,
} from '../scripts/monitoring/index.mjs'

const HOME_CANARY = 'Zrozumieć AI. Zrozumieć przyszłość.'
const POST_CANARY = 'Przykładowy wpis'
const REQUIRED_PATHS = ['/', '/artykuly/przykladowy-wpis']

describe('US30 · Alarm o awarii', () => {
  it('AC30-P: integracja HTTP — 2 awarie, webhook alarmu i recovery, odbiór błędu aplikacji', async () => {
    const result = await runUs30AlarmDrill()

    expect(result.appReceipt.received).toBe(true)
    expect(result.appReceipt.httpStatus).toBeGreaterThanOrEqual(200)
    expect(result.appReceipt.httpStatus).toBeLessThan(300)
    expect(result.appReceipt.observedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(result.errorReceiverDeliveries.length).toBeGreaterThanOrEqual(1)

    const probes = result.journal.entries.filter((e) => e.type === 'probe')
    expect(probes).toHaveLength(4)
    expect(probes[1]).toMatchObject({ success: false, at: '2026-12-20T10:01:00.000Z' })
    expect(probes[2]).toMatchObject({ success: false, at: '2026-12-20T10:02:00.000Z' })
    expect(probes[3]).toMatchObject({ success: true, at: '2026-12-20T10:03:00.000Z' })

    type WebhookDelivery = { at: string; body: unknown; httpStatus: number }
    const downtimeDeliveries = result.alertReceiverDeliveries.filter((d: WebhookDelivery) => {
      const body = d.body
      return (
        body &&
        typeof body === 'object' &&
        'kind' in body &&
        (body as { kind: string }).kind === 'downtime_alert'
      )
    })
    const recoveryDeliveries = result.alertReceiverDeliveries.filter((d: WebhookDelivery) => {
      const body = d.body
      return (
        body &&
        typeof body === 'object' &&
        'kind' in body &&
        (body as { kind: string }).kind === 'recovery'
      )
    })

    expect(downtimeDeliveries).toHaveLength(1)
    expect(recoveryDeliveries).toHaveLength(1)
    expect(downtimeDeliveries[0]?.at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(recoveryDeliveries[0]?.at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(result.alertDeliveries.every((d) => d.acknowledged && d.httpStatus >= 200)).toBe(true)
  })

  it('runSyntheticProbe wykonuje GET na start i stały wpis kontrolny', async () => {
    const config = loadMonitoringConfig()
    const state = { mode: 'healthy' as const }
    const probeServer = await createProbeSiteServer(config, state)
    try {
      const probe = await runSyntheticProbe(probeServer.url, config, '2026-12-20T14:00:00.000Z')
      expect(probe.success).toBe(true)
      expect(probe.pages.map((p) => p.path)).toEqual(REQUIRED_PATHS)
      expect(probe.pages.every((p) => p.ok)).toBe(true)
    } finally {
      await probeServer.close()
    }
  })

  it('evaluateSyntheticProbe: pusta lub niekompletna lista pages kończy się niepowodzeniem', () => {
    const empty = evaluateSyntheticProbe('2026-12-20T15:00:00.000Z', [], REQUIRED_PATHS)
    expect(empty.success).toBe(false)
    expect(empty.incomplete).toBe(true)
    expect(empty.pages).toHaveLength(0)

    const partial = evaluateSyntheticProbe(
      '2026-12-20T15:01:00.000Z',
      [{ path: '/', statusCode: 200, body: HOME_CANARY, canaryFragment: HOME_CANARY }],
      REQUIRED_PATHS,
    )
    expect(partial.success).toBe(false)
    expect(partial.incomplete).toBe(true)
    expect(partial.pages).toHaveLength(2)
    expect(partial.pages.find((p) => p.path === '/')?.ok).toBe(true)
    expect(partial.pages.find((p) => p.path === '/artykuly/przykladowy-wpis')?.reason).toBe(
      'missing',
    )
  })

  it('AC30-N: HTTP 200 bez fragmentu kontrolnego — błąd próby, dostępność obniżona, brak alarmu serii', () => {
    const config = loadMonitoringConfig()
    const machine = createAlertStateMachine({
      threshold: config.consecutiveFailuresForAlert,
      alertRecipient: config.downtimeAlertRecipient,
    })

    const badContent = evaluatePageProbe({
      path: '/',
      statusCode: 200,
      body: '<html>bez hasła</html>',
      canaryFragment: HOME_CANARY,
    })
    expect(badContent.ok).toBe(false)
    expect(badContent.reason).toBe('canary')

    const failedProbe = evaluateSyntheticProbe(
      '2026-12-20T12:00:00.000Z',
      [
        { path: '/', statusCode: 200, body: 'bez hasła', canaryFragment: HOME_CANARY },
        {
          path: '/artykuly/przykladowy-wpis',
          statusCode: 200,
          body: POST_CANARY,
          canaryFragment: POST_CANARY,
        },
      ],
      REQUIRED_PATHS,
    )
    expect(failedProbe.success).toBe(false)

    const { events } = machine.recordProbeResult(false, failedProbe.at)
    expect(events).toHaveLength(0)
    expect(machine.consecutiveFailures).toBe(1)

    const goodProbe = evaluateSyntheticProbe(
      '2026-12-20T12:01:00.000Z',
      [
        { path: '/', statusCode: 200, body: HOME_CANARY, canaryFragment: HOME_CANARY },
        {
          path: '/artykuly/przykladowy-wpis',
          statusCode: 200,
          body: POST_CANARY,
          canaryFragment: POST_CANARY,
        },
      ],
      REQUIRED_PATHS,
    )
    machine.recordProbeResult(goodProbe.success, goodProbe.at)
    expect(machine.consecutiveFailures).toBe(0)

    const metrics = computeAvailabilityMetrics([
      { scheduled: true, executed: true, success: false },
      { scheduled: true, executed: true, success: true },
    ])
    expect(metrics.availability).toEqual({ numerator: 1, denominator: 2, ratio: 0.5 })
    expect(metrics.gapCountsAsSuccess).toBe(false)
  })

  it('AC30-B: 10 zaplanowanych, 9 wykonanych, 8 poprawnych — 8/9 i 9/10, przerwa nie sukces, odbiorca kosztów', () => {
    const config = loadMonitoringConfig()
    const cost = assertCostAlertRecipientConfigured(config)
    expect(cost.configured).toBe(true)
    expect(cost.address).toBe(config.costAlertRecipient.address)

    const slots = Array.from({ length: 10 }, (_, index) => {
      if (index === 9) {
        return { scheduled: true, executed: false, success: false }
      }
      const success = index < 8
      return { scheduled: true, executed: true, success }
    })

    const gap = recordProbeGap('2026-12-20T13:09:00.000Z')
    expect(gap.executed).toBe(false)
    expect(gap.success).toBe(false)
    expect(gap.gap).toBe(true)

    const metrics = computeAvailabilityMetrics(slots)
    expect(metrics.scheduled).toBe(10)
    expect(metrics.executed).toBe(9)
    expect(metrics.successful).toBe(8)
    expect(metrics.gaps).toBe(1)
    expect(metrics.availability.numerator).toBe(8)
    expect(metrics.availability.denominator).toBe(9)
    expect(metrics.coverage.numerator).toBe(9)
    expect(metrics.coverage.denominator).toBe(10)
    expect(metrics.gapCountsAsSuccess).toBe(false)

    const gapSlot = slots[9]
    expect(gapSlot.executed).toBe(false)
    expect(gapSlot.success).toBe(false)
  })

  it('konfiguracja monitoruje start i stały wpis kontrolny', () => {
    const config = loadMonitoringConfig()
    expect(config.targets.map((t) => t.path)).toEqual(REQUIRED_PATHS)
    expect(config.probeIntervalMinutes).toBe(1)
    expect(config.consecutiveFailuresForAlert).toBe(2)
    expect(config.appErrorReceipt.provider).toBeTruthy()
    expect('configured' in config.appErrorReceipt).toBe(false)
  })
})
