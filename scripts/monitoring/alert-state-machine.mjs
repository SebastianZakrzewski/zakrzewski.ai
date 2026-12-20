/** @typedef {'downtime_alert' | 'recovery'} AlertKind */

/** @typedef {{ kind: AlertKind, at: string, consecutiveFailures?: number }} MonitoringAlertEvent */

/**
 * @param {{ threshold?: number, alertRecipient: { address: string, displayName: string } }} options
 */
export function createAlertStateMachine(options) {
  const threshold = options.threshold ?? 2
  let consecutiveFailures = 0
  let downtimeActive = false

  return {
    get consecutiveFailures() {
      return consecutiveFailures
    },
    get downtimeActive() {
      return downtimeActive
    },
    /**
     * @param {boolean} success
     * @param {string} at
     * @returns {{ events: MonitoringAlertEvent[], notifications: Array<{ type: string, at: string, recipient: string }> }}
     */
    recordProbeResult(success, at) {
      /** @type {MonitoringAlertEvent[]} */
      const events = []
      /** @type {Array<{ type: string, at: string, recipient: string }>} */
      const notifications = []

      if (success) {
        if (downtimeActive) {
          downtimeActive = false
          const recovery = { kind: /** @type {AlertKind} */ ('recovery'), at }
          events.push(recovery)
          notifications.push({
            type: 'recovery',
            at,
            recipient: options.alertRecipient.address,
          })
        }
        consecutiveFailures = 0
        return { events, notifications }
      }

      consecutiveFailures += 1
      if (consecutiveFailures >= threshold && !downtimeActive) {
        downtimeActive = true
        const alert = {
          kind: /** @type {AlertKind} */ ('downtime_alert'),
          at,
          consecutiveFailures,
        }
        events.push(alert)
        notifications.push({
          type: 'downtime_alert',
          at,
          recipient: options.alertRecipient.address,
        })
      }

      return { events, notifications }
    },
  }
}
