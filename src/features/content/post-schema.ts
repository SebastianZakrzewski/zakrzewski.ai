import { z } from 'zod'
import { experimentSchema } from './experiment-schema.ts'
import type { ExperimentMetadata } from './experiment-schema.ts'
import { POST_CATEGORIES, POST_FORMATS } from './post-labels.ts'
import type { PostCategory, PostFormat } from './post-labels.ts'

export { POST_CATEGORIES, POST_FORMATS } from './post-labels.ts'
export type { PostCategory, PostFormat } from './post-labels.ts'
export { EXPERIMENT_STAGES } from './experiment-schema.ts'
export type { ExperimentMetadata, ExperimentPlan, ExperimentResults } from './experiment-schema.ts'

export const AUTHOR_ID = 'sebastian-zakrzewski'
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const POST_STATUSES = ['draft', 'published'] as const
export const POST_SERIES = ['laboratory'] as const

const isoDate = z.iso.date()
const nonEmpty = z.string().trim().min(1)

const coverSchema = z
  .object({
    file: nonEmpty,
    alt: nonEmpty,
    coverCrop: nonEmpty.optional(),
    rights: nonEmpty.optional(),
  })
  .strict()

const sourceSchema = z
  .object({
    title: nonEmpty,
    url: z.url().refine((value) => value.startsWith('https://') || value.startsWith('http://'), {
      message: 'adres źródła musi używać http lub https',
    }),
  })
  .strict()

export const postMetadataSchema = z
  .object({
    status: z.enum(POST_STATUSES).optional(),
    title: nonEmpty.optional(),
    lead: nonEmpty.optional(),
    author: z.literal(AUTHOR_ID).optional(),
    category: z.enum(POST_CATEGORIES).optional(),
    format: z.enum(POST_FORMATS).optional(),
    series: z.enum(POST_SERIES).optional(),
    tags: z.array(nonEmpty).optional(),
    publishedAt: isoDate.optional(),
    updatedAt: isoDate.optional(),
    cover: coverSchema.optional(),
    sources: z.array(sourceSchema).optional(),
    experiment: experimentSchema.optional(),
  })
  .strict()

export type PostMetadataInput = z.infer<typeof postMetadataSchema>
export type PostStatus = (typeof POST_STATUSES)[number]

export type ValidatedDraft = {
  status: 'draft'
  slug: string
  title: string
  file: string
}

export type ValidatedPublishedPost = {
  status: 'published'
  slug: string
  title: string
  lead: string
  author: typeof AUTHOR_ID
  category: PostCategory
  format: PostFormat
  series?: (typeof POST_SERIES)[number]
  tags: string[]
  publishedAt: string
  updatedAt?: string
  cover: { file: string; alt: string; coverCrop?: string; rights?: string }
  sources: { title: string; url: string }[]
  experiment?: ExperimentMetadata
  file: string
}

export type ValidatedPost = ValidatedDraft | ValidatedPublishedPost
