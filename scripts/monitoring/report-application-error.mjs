/**
 * @param {string | undefined} endpointUrl
 * @returns {string}
 */
export function resolveAppErrorWebhookUrl(endpointUrl = process.env.APP_ERROR_WEBHOOK_URL) {
  const url = endpointUrl?.trim()
  if (!url) {
    throw new Error('Brak APP_ERROR_WEBHOOK_URL — ustaw adres odbioru błędów aplikacji')
  }
  return url
}

/**
 * @param {Error} error
 * @param {string} endpointUrl
 * @param {typeof fetch} [fetchImpl]
 */
export async function reportApplicationError(error, endpointUrl, fetchImpl = fetch) {
  const reportedAt = new Date().toISOString()
  const payload = {
    type: 'application_error',
    name: error.name,
    message: error.message,
    reportedAt,
  }
  const response = await fetchImpl(endpointUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  })
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Odbiór błędu aplikacji nie powiodł się: HTTP ${response.status}`)
  }
  const observedAt = new Date().toISOString()
  return {
    received: true,
    httpStatus: response.status,
    observedAt,
    reportedAt,
    payload,
  }
}
