import { z } from 'zod'
import { ALLOWED_EVENT_NAMES } from './telemetry-config.ts'

const deviceClassSchema = z.enum(['mobile', 'desktop'])
const pageTypeSchema = z.enum([
  'home',
  'archive',
  'article',
  'laboratory',
  'about',
  'privacy',
  'not_found',
  'other',
])

const forbiddenKeys = ['query', 'phrase', 'search', 'q', 'keystroke', 'email', 'ip', 'userId']

function propsWithoutForbidden(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null) return {}
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    const lower = key.toLowerCase()
    if (forbiddenKeys.some((f) => lower.includes(f))) continue
    if (typeof value === 'string' && value.length > 200) continue
    out[key] = value
  }
  return out
}

export const telemetryEventSchema = z
  .object({
    name: z.enum(ALLOWED_EVENT_NAMES),
    props: z.record(z.string(), z.unknown()).optional(),
  })
  .transform((event) => ({
    name: event.name,
    props: propsWithoutForbidden(event.props ?? {}),
  }))

export const telemetryBatchSchema = z.object({
  events: z.array(telemetryEventSchema).min(1).max(32),
})

export type TelemetryEventPayload = z.infer<typeof telemetryEventSchema>

export const webVitalMetricSchema = z.enum(['LCP', 'CLS', 'INP'])

export function sanitizeTelemetryProps(
  props: Record<string, unknown>,
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(propsWithoutForbidden(props))) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value
    }
  }
  return out
}

export { deviceClassSchema, pageTypeSchema }
