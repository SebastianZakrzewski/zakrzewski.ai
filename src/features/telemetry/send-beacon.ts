'use client'

import { TELEMETRY_BEACON_PATH } from './telemetry-config.ts'
import type { TelemetryEventPayload } from './telemetry-schema.ts'

export function sendTelemetryEvents(events: TelemetryEventPayload[]): void {
  if (events.length === 0 || typeof window === 'undefined') return

  const body = JSON.stringify({ events })
  const url = TELEMETRY_BEACON_PATH

  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: 'application/json' })
    if (navigator.sendBeacon(url, blob)) return
  }

  void fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
    credentials: 'same-origin',
  })
}

export function trackTelemetryEvent(
  name: TelemetryEventPayload['name'],
  props?: Record<string, string | number | boolean>,
): void {
  sendTelemetryEvents([{ name, props: props ?? {} }])
}
