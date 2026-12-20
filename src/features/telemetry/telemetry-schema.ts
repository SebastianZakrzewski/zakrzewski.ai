import { z } from 'zod'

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

const deviceClassSchema = z.enum(['mobile', 'desktop'])

const pageContextSchema = z
  .object({
    pageType: pageTypeSchema,
    deviceType: deviceClassSchema,
  })
  .strict()

const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9][a-z0-9-]*$/)

const viewPostEventSchema = z
  .object({
    name: z.literal('view_post'),
    props: pageContextSchema
      .extend({
        hasRecommendations: z.literal(true),
        articleSlug: slugSchema,
      })
      .strict(),
  })
  .strict()

const relatedOpenEventSchema = z
  .object({
    name: z.literal('related_open'),
    props: pageContextSchema
      .extend({
        sourceSlug: slugSchema,
        targetSlug: slugSchema,
      })
      .strict(),
  })
  .strict()

const searchOutcomeEventSchema = z
  .object({
    name: z.literal('search_outcome'),
    props: pageContextSchema
      .extend({
        outcome: z.enum(['select', 'no_hits']),
        hitCount: z.number().int().min(0).max(5000),
      })
      .strict(),
  })
  .strict()

const contactClickEventSchema = z
  .object({
    name: z.literal('contact_click'),
    props: pageContextSchema
      .extend({
        channel: z.literal('email'),
      })
      .strict(),
  })
  .strict()

const authorOpenEventSchema = z
  .object({
    name: z.literal('author_open'),
    props: pageContextSchema.strict(),
  })
  .strict()

const webVitalMetricSchema = z.enum(['LCP', 'CLS', 'INP'])

const webVitalEventSchema = z
  .object({
    name: z.literal('web_vital'),
    props: z
      .object({
        pageType: pageTypeSchema,
        deviceType: deviceClassSchema,
        metric: webVitalMetricSchema,
        value: z.number(),
      })
      .strict()
      .superRefine((props, ctx) => {
        if (props.metric === 'INP' && props.value <= 0) {
          ctx.addIssue({ code: 'custom', message: 'INP value must be > 0' })
        }
        if ((props.metric === 'LCP' || props.metric === 'CLS') && props.value < 0) {
          ctx.addIssue({ code: 'custom', message: 'LCP/CLS value must be >= 0' })
        }
      }),
  })
  .strict()

export const telemetryEventSchema = z.discriminatedUnion('name', [
  viewPostEventSchema,
  relatedOpenEventSchema,
  searchOutcomeEventSchema,
  contactClickEventSchema,
  authorOpenEventSchema,
  webVitalEventSchema,
])

export const telemetryBatchSchema = z
  .object({
    events: z.array(telemetryEventSchema).min(1).max(32),
  })
  .strict()

export type TelemetryEventPayload = z.infer<typeof telemetryEventSchema>

export type EnrichedTelemetryEvent = TelemetryEventPayload & { releaseId: string }

export { deviceClassSchema, pageTypeSchema, webVitalMetricSchema }
