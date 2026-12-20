#!/usr/bin/env node
/**
 * Ćwiczenie poza produkcją — US30 / AC30-P (symulacja bez zewnętrznej wysyłki).
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  loadMonitoringConfig,
  assertCostAlertRecipientConfigured,
  describeAppErrorReceipt,
  evaluateSyntheticProbe,
  createAlertStateMachine,
  createProbeJournal,
} from './monitoring/index.mjs'

const config = loadMonitoringConfig()
const journal = createProbeJournal()
const machine = createAlertStateMachine({
  threshold: config.consecutiveFailuresForAlert,
  alertRecipient: config.downtimeAlertRecipient,
})

journal.logAppErrorReceipt(describeAppErrorReceipt(config))
journal.logCostAlertConfig(assertCostAlertRecipientConfigured(config))

const home = config.targets[0]
const post = config.targets[1]

function failingSnapshot() {
  return [
    { path: home.path, statusCode: 503, body: '', canaryFragment: home.canaryFragment },
    {
      path: post.path,
      statusCode: 200,
      body: post.canaryFragment,
      canaryFragment: post.canaryFragment,
    },
  ]
}

function healthySnapshot() {
  return [
    {
      path: home.path,
      statusCode: 200,
      body: `<main>${home.canaryFragment}</main>`,
      canaryFragment: home.canaryFragment,
    },
    {
      path: post.path,
      statusCode: 200,
      body: `<h1>${post.canaryFragment}</h1>`,
      canaryFragment: post.canaryFragment,
    },
  ]
}

const timeline = [
  { at: '2026-12-20T10:00:00.000Z', pages: healthySnapshot() },
  { at: '2026-12-20T10:01:00.000Z', pages: failingSnapshot() },
  { at: '2026-12-20T10:02:00.000Z', pages: failingSnapshot() },
  { at: '2026-12-20T10:03:00.000Z', pages: healthySnapshot() },
]

for (const step of timeline) {
  const evaluation = evaluateSyntheticProbe(step.at, step.pages)
  journal.logProbe(evaluation)
  const { events, notifications } = machine.recordProbeResult(evaluation.success, step.at)
  for (const event of events) {
    journal.logAlert(event)
  }
  for (const note of notifications) {
    journal.logAlert({
      kind: 'notification_logged',
      at: note.at,
      channel: note.type,
      recipient: note.recipient,
    })
  }
}

const report = journal.toJSON()
const outPath = join(process.cwd(), 'ops', 'us30-drill-journal.json')
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
process.stdout.write(`${JSON.stringify(report)}\n`)
