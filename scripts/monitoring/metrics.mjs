/** @typedef {{
  scheduled: boolean,
  executed: boolean,
  success: boolean,
}} ProbeSlot */

/**
 * @param {ProbeSlot[]} slots
 */
export function computeAvailabilityMetrics(slots) {
  const scheduled = slots.filter((s) => s.scheduled).length
  const executed = slots.filter((s) => s.scheduled && s.executed).length
  const successful = slots.filter((s) => s.scheduled && s.executed && s.success).length
  const gaps = slots.filter((s) => s.scheduled && !s.executed).length

  return {
    scheduled,
    executed,
    successful,
    gaps,
    gapCountsAsSuccess: false,
    availability: {
      numerator: successful,
      denominator: executed,
      ratio: executed === 0 ? null : successful / executed,
    },
    coverage: {
      numerator: executed,
      denominator: scheduled,
      ratio: scheduled === 0 ? null : executed / scheduled,
    },
  }
}
