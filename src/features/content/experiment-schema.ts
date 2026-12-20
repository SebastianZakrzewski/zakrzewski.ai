import { z } from 'zod'

export const EXPERIMENT_STAGES = ['plan', 'results'] as const

const isoDate = z.iso.date()
const nonEmpty = z.string().trim().min(1)

export const experimentPlanSchema = z
  .object({
    stage: z.literal('plan'),
    question: nonEmpty,
  })
  .strict()

export const experimentResultsSchema = z
  .object({
    stage: z.literal('results'),
    question: nonEmpty,
    resultsDate: isoDate,
    modelVersion: nonEmpty,
    tools: z.array(nonEmpty).min(1),
    prompt: nonEmpty,
    trialCount: z.number().int().positive(),
    observations: nonEmpty,
    limitations: nonEmpty,
    conclusions: nonEmpty,
  })
  .strict()

export const experimentSchema = z.discriminatedUnion('stage', [
  experimentPlanSchema,
  experimentResultsSchema,
])

export type ExperimentPlan = z.infer<typeof experimentPlanSchema>
export type ExperimentResults = z.infer<typeof experimentResultsSchema>
export type ExperimentMetadata = z.infer<typeof experimentSchema>
