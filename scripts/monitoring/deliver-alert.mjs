/** @typedef {{ kind: string, at: string, consecutiveFailures?: number, recipient?: string }} AlertDeliveryPayload */

/**
 * @param {string | undefined} webhookUrl
 * @returns {string}
 */
export function resolveMonitorAlertWebhookUrl(webhookUrl = process.env.MONITOR_ALERT_WEBHOOK_URL) {
  const url = webhookUrl?.trim()
  if (!url) {
    throw new Error('Brak MONITOR_ALERT_WEBHOOK_URL — ustaw adres webhooka alarmów')
  }
  return url
}

/**
 * @param {string} webhookUrl
 * @param {AlertDeliveryPayload} event
 * @param {typeof fetch} [fetchImpl]
 */
export async function deliverAlert(webhookUrl, event, fetchImpl = fetch) {
  const deliveredAt = new Date().toISOString()
  const response = await fetchImpl(webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ ...event, deliveredAt }),
  })
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Dostawa alertu nie powiodła się: HTTP ${response.status}`)
  }
  return {
    deliveredAt,
    httpStatus: response.status,
    acknowledged: true,
  }
}
