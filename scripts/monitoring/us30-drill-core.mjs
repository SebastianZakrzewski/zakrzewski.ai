import { loadMonitoringConfig, assertCostAlertRecipientConfigured } from './config.mjs'
import { runSyntheticProbe } from './run-synthetic-probe.mjs'
import { createAlertStateMachine } from './alert-state-machine.mjs'
import { createProbeJournal } from './journal.mjs'
import { deliverAlert } from './deliver-alert.mjs'
import { reportApplicationError } from './report-application-error.mjs'
import { createProbeSiteServer, createWebhookReceiverServer } from './local-servers.mjs'

/**
 * @param {{
 *   alertWebhookUrl?: string,
 *   appErrorWebhookUrl?: string,
 *   fetchImpl?: typeof fetch,
 * }} [options]
 */
export async function runUs30AlarmDrill(options = {}) {
  const config = loadMonitoringConfig()
  const fetchImpl = options.fetchImpl ?? fetch
  const probeState = { mode: /** @type {'healthy' | 'degraded'} */ ('healthy') }

  const probeServer = await createProbeSiteServer(config, probeState)
  const alertReceiver = await createWebhookReceiverServer()
  const errorReceiver = await createWebhookReceiverServer()

  const alertWebhookUrl = options.alertWebhookUrl ?? alertReceiver.url
  const appErrorWebhookUrl = options.appErrorWebhookUrl ?? errorReceiver.url

  const journal = createProbeJournal()
  const machine = createAlertStateMachine({
    threshold: config.consecutiveFailuresForAlert,
    alertRecipient: config.downtimeAlertRecipient,
  })

  journal.logCostAlertConfig(assertCostAlertRecipientConfigured(config))

  try {
    const appReceipt = await reportApplicationError(
      new Error('US30 drill — syntetyczny błąd aplikacji do weryfikacji odbioru'),
      appErrorWebhookUrl,
      fetchImpl,
    )
    journal.logAppErrorReceipt(appReceipt)

    const steps = [
      { at: '2026-12-20T10:00:00.000Z', mode: /** @type {const} */ ('healthy') },
      { at: '2026-12-20T10:01:00.000Z', mode: 'degraded' },
      { at: '2026-12-20T10:02:00.000Z', mode: 'degraded' },
      { at: '2026-12-20T10:03:00.000Z', mode: 'healthy' },
    ]

    /** @type {Array<Awaited<ReturnType<typeof deliverAlert>>>} */
    const alertDeliveries = []

    for (const step of steps) {
      probeServer.setMode(step.mode)
      const evaluation = await runSyntheticProbe(probeServer.url, config, step.at, fetchImpl)
      journal.logProbe(evaluation)

      const { events } = machine.recordProbeResult(evaluation.success, step.at)
      for (const event of events) {
        journal.logAlert(event)
        const delivery = await deliverAlert(
          alertWebhookUrl,
          {
            kind: event.kind,
            at: event.at,
            consecutiveFailures: event.consecutiveFailures,
            recipient: config.downtimeAlertRecipient.address,
          },
          fetchImpl,
        )
        alertDeliveries.push(delivery)
        journal.logAlert({
          kind: 'webhook_delivery',
          at: delivery.deliveredAt,
          probeEventAt: event.at,
          httpStatus: delivery.httpStatus,
        })
      }
    }

    return {
      journal,
      alertReceiverDeliveries: alertReceiver.deliveries,
      errorReceiverDeliveries: errorReceiver.deliveries,
      alertDeliveries,
      appReceipt,
      probeBaseUrl: probeServer.url,
    }
  } finally {
    await probeServer.close()
    await alertReceiver.close()
    await errorReceiver.close()
  }
}
