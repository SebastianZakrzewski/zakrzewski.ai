/** @typedef {import('./probe-evaluator.mjs').SyntheticProbeEvaluation} SyntheticProbeEvaluation */
/** @typedef {import('./alert-state-machine.mjs').MonitoringAlertEvent} MonitoringAlertEvent */

/**
 * @param {object} entry
 */
export function createProbeJournal() {
  /** @type {Array<Record<string, unknown>>} */
  const entries = []

  return {
    get entries() {
      return [...entries]
    },
    /** @param {SyntheticProbeEvaluation | ReturnType<import('./probe-evaluator.mjs').recordProbeGap>} probe */
    logProbe(probe) {
      entries.push({ type: 'probe', ...probe })
    },
    /** @param {MonitoringAlertEvent} event */
    logAlert(event) {
      entries.push({ type: 'alert', ...event })
    },
    /** @param {Record<string, unknown>} receipt */
    logAppErrorReceipt(receipt) {
      entries.push({ type: 'app_error_receipt', ...receipt })
    },
    /** @param {Record<string, unknown>} cost */
    logCostAlertConfig(cost) {
      entries.push({ type: 'cost_alert_recipient', ...cost })
    },
    toJSON() {
      return {
        generatedAt: new Date().toISOString(),
        entries,
      }
    },
  }
}
