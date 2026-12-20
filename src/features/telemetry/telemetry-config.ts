/**
 * Uzgodniona konfiguracja pomiarów (US26 · N20).
 * Schemat zdarzeń jest kompatybilny z pierwszoplanowym beaconem / Plausible / Vercel Web Analytics.
 */

export const TELEMETRY_BEACON_PATH = '/api/telemetry'

/** Przechwytywanie beaconów — testy E2E lub środowisko nieprodukcyjne; nigdy na APP_ENV=production (N20). */
export function telemetryCaptureEnabled(): boolean {
  if (process.env.TELEMETRY_CAPTURE !== '1') return false
  if (process.env.APP_ENV === 'production') return false
  if (process.env.TELEMETRY_TEST_CAPTURE === '1') return true
  if (process.env.NODE_ENV === 'production') return false
  return true
}

export const TELEMETRY_PROVIDER_ID = 'first-party-beacon' as const

/** Retencja zbiorczych zdarzeń w logach hostingu (miesiące). */
export const TELEMETRY_RETENTION_MONTHS = 12

export const ALLOWED_EVENT_NAMES = [
  'view_post',
  'related_open',
  'author_open',
  'contact_click',
  'search_outcome',
  'web_vital',
] as const

export type TelemetryEventName = (typeof ALLOWED_EVENT_NAMES)[number]
