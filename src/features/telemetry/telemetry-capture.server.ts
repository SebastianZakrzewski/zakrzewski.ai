import type { EnrichedTelemetryEvent } from './telemetry-schema.ts'
import { telemetryCaptureEnabled } from './telemetry-config.ts'

type CaptureRecord = EnrichedTelemetryEvent & { receivedAt: string }

const globalStore = globalThis as unknown as {
  __zakrzTelemetryCapture?: CaptureRecord[]
}

function store(): CaptureRecord[] {
  if (!globalStore.__zakrzTelemetryCapture) {
    globalStore.__zakrzTelemetryCapture = []
  }
  return globalStore.__zakrzTelemetryCapture
}

export function appendTelemetryCapture(events: EnrichedTelemetryEvent[]): void {
  if (!telemetryCaptureEnabled()) return
  const bucket = store()
  const receivedAt = new Date().toISOString()
  for (const event of events) {
    bucket.push({ ...event, receivedAt })
  }
}

export function listTelemetryCapture(): CaptureRecord[] {
  if (!telemetryCaptureEnabled()) return []
  return [...store()]
}

export function resetTelemetryCapture(): void {
  if (!telemetryCaptureEnabled()) return
  globalStore.__zakrzTelemetryCapture = []
}
