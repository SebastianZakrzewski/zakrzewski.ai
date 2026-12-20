/**
 * Uzgodniona konfiguracja pomiarów (US26 · N20).
 * Schemat zdarzeń jest kompatybilny z pierwszoplanowym beaconem / Plausible / Vercel Web Analytics.
 */

export const TELEMETRY_BEACON_PATH = '/api/telemetry'

/** Tryb przechwytywania zdarzeń w testach E2E (bez zewnętrznego dostawcy). */
export function telemetryCaptureEnabled(): boolean {
  return process.env.TELEMETRY_CAPTURE === '1'
}

export const TELEMETRY_PROVIDER_ID = 'first-party-beacon' as const

/** Retencja zbiorczych zdarzeń po stronie hostingu (miesiące). */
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
