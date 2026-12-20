import { NextResponse } from 'next/server'
import { appendTelemetryCapture } from '@/features/telemetry/telemetry-capture.server.ts'
import { readRuntimeReleaseId } from '@/features/telemetry/runtime-release-id.ts'
import { logTelemetryEvents } from '@/features/telemetry/telemetry-sink.server.ts'
import {
  telemetryBatchSchema,
  type EnrichedTelemetryEvent,
} from '@/features/telemetry/telemetry-schema.ts'

export async function POST(request: Request): Promise<NextResponse> {
  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const parsed = telemetryBatchSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 })
  }

  const releaseId = readRuntimeReleaseId()
  const enriched: EnrichedTelemetryEvent[] = parsed.data.events.map((event) => ({
    ...event,
    releaseId,
  }))

  logTelemetryEvents(enriched)
  appendTelemetryCapture(enriched)

  return new NextResponse(null, { status: 204 })
}
