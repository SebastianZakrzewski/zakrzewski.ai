import type { EnrichedTelemetryEvent } from './telemetry-schema.ts'

export function logTelemetryEvents(events: EnrichedTelemetryEvent[]): void {
  const ts = new Date().toISOString()
  for (const event of events) {
    console.info(
      JSON.stringify({
        kind: 'zakrz_telemetry',
        ts,
        releaseId: event.releaseId,
        name: event.name,
        props: event.props,
      }),
    )
  }
}
