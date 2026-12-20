import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const CONFIG_PATH = join(process.cwd(), 'ops', 'monitoring.config.json')

/** @typedef {{ path: string, canaryFragment: string }} ProbeTarget */
/** @typedef {{
  probeIntervalMinutes: number,
  consecutiveFailuresForAlert: number,
  monthlyAvailabilityTarget: number,
  targets: ProbeTarget[],
  downtimeAlertRecipient: { role: string, displayName: string, channel: string, address: string },
  costAlertRecipient: { displayName: string, channel: string, address: string },
  appErrorReceipt: { provider: string, configured: boolean, description: string },
}} MonitoringConfig */

/**
 * @param {unknown} value
 * @returns {value is MonitoringConfig}
 */
function assertMonitoringConfig(value) {
  if (!value || typeof value !== 'object') return false
  const c = /** @type {Record<string, unknown>} */ (value)
  if (typeof c.probeIntervalMinutes !== 'number' || c.probeIntervalMinutes < 1) return false
  if (typeof c.consecutiveFailuresForAlert !== 'number' || c.consecutiveFailuresForAlert < 1)
    return false
  if (!Array.isArray(c.targets) || c.targets.length < 1) return false
  for (const t of c.targets) {
    if (!t || typeof t !== 'object') return false
    const target = /** @type {Record<string, unknown>} */ (t)
    if (typeof target.path !== 'string' || !target.path.startsWith('/')) return false
    if (typeof target.canaryFragment !== 'string' || target.canaryFragment.length < 1) return false
  }
  const downtime = c.downtimeAlertRecipient
  if (!downtime || typeof downtime !== 'object') return false
  if (typeof downtime.address !== 'string' || downtime.address.length < 3) return false
  const cost = c.costAlertRecipient
  if (!cost || typeof cost !== 'object') return false
  if (typeof cost.address !== 'string' || cost.address.length < 3) return false
  const appErr = c.appErrorReceipt
  if (!appErr || typeof appErr !== 'object') return false
  if (typeof appErr.configured !== 'boolean') return false
  return true
}

/** @returns {MonitoringConfig} */
export function loadMonitoringConfig() {
  const raw = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
  if (!assertMonitoringConfig(raw)) {
    throw new Error(`Niepoprawna konfiguracja monitoringu: ${CONFIG_PATH}`)
  }
  return raw
}

/** @param {MonitoringConfig} config */
export function assertCostAlertRecipientConfigured(config) {
  const recipient = config.costAlertRecipient
  if (!recipient?.address?.trim()) {
    throw new Error('Brak skonfigurowanego odbiorcy alertów kosztowych')
  }
  return {
    configured: true,
    address: recipient.address,
    channel: recipient.channel,
    displayName: recipient.displayName,
  }
}

/** @param {MonitoringConfig} config */
export function describeAppErrorReceipt(config) {
  const receipt = config.appErrorReceipt
  if (!receipt.configured) {
    throw new Error('Odbiór błędu aplikacji nie jest skonfigurowany')
  }
  return {
    provider: receipt.provider,
    configured: true,
    loggedAt: new Date().toISOString(),
  }
}
