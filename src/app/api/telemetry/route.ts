import { NextResponse } from 'next/server'
import { appendTelemetryCapture } from '@/features/telemetry/telemetry-capture.server.ts'
import { telemetryBatchSchema } from '@/features/telemetry/telemetry-schema.ts'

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

  appendTelemetryCapture(parsed.data.events)
  return new NextResponse(null, { status: 204 })
}
