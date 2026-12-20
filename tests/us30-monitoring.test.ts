import { describe, expect, it } from 'vitest'
import {
  loadMonitoringConfig,
  assertCostAlertRecipientConfigured,
  describeAppErrorReceipt,
  evaluatePageProbe,
  evaluateSyntheticProbe,
  recordProbeGap,
  computeAvailabilityMetrics,
  createAlertStateMachine,
  createProbeJournal,
} from '../scripts/monitoring/index.mjs'

const HOME_CANARY = 'Zrozumieć AI. Zrozumieć przyszłość.'
const POST_CANARY = 'Przykładowy wpis'

describe('US30 · Alarm o awarii', () => {
  it('AC30-P: dwa kolejne błędy, alarm, potwierdzenie powrotu, czasy i odbiór błędu aplikacji', () => {
    const config = loadMonitoringConfig()
    const journal = createProbeJournal()
    const machine = createAlertStateMachine({
      threshold: config.consecutiveFailuresForAlert,
      alertRecipient: config.downtimeAlertRecipient,
    })

    const appReceipt = describeAppErrorReceipt(config)
    journal.logAppErrorReceipt(appReceipt)
    expect(appReceipt.configured).toBe(true)
    expect(appReceipt.loggedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)

    const failPages = [
      { path: '/', statusCode: 500, body: '', canaryFragment: HOME_CANARY },
      {
        path: '/artykuly/przykladowy-wpis',
        statusCode: 200,
        body: POST_CANARY,
        canaryFragment: POST_CANARY,
      },
    ]
    const okPages = [
      { path: '/', statusCode: 200, body: HOME_CANARY, canaryFragment: HOME_CANARY },
      {
        path: '/artykuly/przykladowy-wpis',
        statusCode: 200,
        body: POST_CANARY,
        canaryFragment: POST_CANARY,
      },
    ]

    const t1 = '2026-12-20T11:00:00.000Z'
    const t2 = '2026-12-20T11:01:00.000Z'
    const t3 = '2026-12-20T11:02:00.000Z'

    const probe1 = evaluateSyntheticProbe(t1, failPages)
    journal.logProbe(probe1)
    const after1 = machine.recordProbeResult(probe1.success, t1)
    for (const event of after1.events) journal.logAlert(event)
    expect(after1.events).toHaveLength(0)
    expect(machine.consecutiveFailures).toBe(1)

    const probe2 = evaluateSyntheticProbe(t2, failPages)
    journal.logProbe(probe2)
    const after2 = machine.recordProbeResult(probe2.success, t2)
    for (const event of after2.events) journal.logAlert(event)
    expect(after2.events.map((e) => e.kind)).toEqual(['downtime_alert'])
    expect(after2.notifications[0]?.type).toBe('downtime_alert')
    expect(after2.notifications[0]?.recipient).toBe(config.downtimeAlertRecipient.address)
    expect(machine.downtimeActive).toBe(true)

    const probe3 = evaluateSyntheticProbe(t3, okPages)
    journal.logProbe(probe3)
    const after3 = machine.recordProbeResult(probe3.success, t3)
    for (const event of after3.events) journal.logAlert(event)
    expect(after3.events.map((e) => e.kind)).toEqual(['recovery'])
    expect(after3.notifications[0]?.type).toBe('recovery')

    const logged = journal.entries
    expect(logged.filter((e) => e.type === 'probe')).toHaveLength(3)
    expect(logged.find((e) => e.type === 'probe' && e.at === t2)).toMatchObject({ success: false })
    expect(logged.some((e) => e.type === 'app_error_receipt')).toBe(true)
    expect(logged.some((e) => e.kind === 'downtime_alert' && e.at === t2)).toBe(true)
    expect(logged.some((e) => e.kind === 'recovery' && e.at === t3)).toBe(true)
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

    const failedProbe = evaluateSyntheticProbe('2026-12-20T12:00:00.000Z', [
      { path: '/', statusCode: 200, body: 'bez hasła', canaryFragment: HOME_CANARY },
      {
        path: '/artykuly/przykladowy-wpis',
        statusCode: 200,
        body: POST_CANARY,
        canaryFragment: POST_CANARY,
      },
    ])
    expect(failedProbe.success).toBe(false)

    const { events } = machine.recordProbeResult(false, failedProbe.at)
    expect(events).toHaveLength(0)
    expect(machine.consecutiveFailures).toBe(1)

    const goodProbe = evaluateSyntheticProbe('2026-12-20T12:01:00.000Z', [
      { path: '/', statusCode: 200, body: HOME_CANARY, canaryFragment: HOME_CANARY },
      {
        path: '/artykuly/przykladowy-wpis',
        statusCode: 200,
        body: POST_CANARY,
        canaryFragment: POST_CANARY,
      },
    ])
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
    expect(config.targets.map((t) => t.path)).toEqual(['/', '/artykuly/przykladowy-wpis'])
    expect(config.probeIntervalMinutes).toBe(1)
    expect(config.consecutiveFailuresForAlert).toBe(2)
  })
})
