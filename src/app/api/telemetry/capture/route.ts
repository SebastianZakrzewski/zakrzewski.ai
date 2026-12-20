import { NextResponse } from 'next/server'
import {
  listTelemetryCapture,
  resetTelemetryCapture,
} from '@/features/telemetry/telemetry-capture.server.ts'
import { telemetryCaptureEnabled } from '@/features/telemetry/telemetry-config.ts'

export async function GET(request: Request): Promise<NextResponse> {
  if (!telemetryCaptureEnabled()) {
    return NextResponse.json({ error: 'capture_disabled' }, { status: 404 })
  }
  const url = new URL(request.url)
  if (url.searchParams.get('reset') === '1') {
    resetTelemetryCapture()
  }
  return NextResponse.json({ events: listTelemetryCapture() })
}

export async function DELETE(): Promise<NextResponse> {
  if (!telemetryCaptureEnabled()) {
    return NextResponse.json({ error: 'capture_disabled' }, { status: 404 })
  }
  resetTelemetryCapture()
  return new NextResponse(null, { status: 204 })
}
