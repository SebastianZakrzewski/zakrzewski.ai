import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'
import { z } from 'zod'

export const REQUIRED_DEPENDENCY_STORIES = ['US24', 'US25', 'US26', 'US29', 'US30', 'US31'] as const

export const REQUIRED_ACCEPTANCE_TRACKS = [
  'T01',
  'T02',
  'T03',
  'T04',
  'T05',
  'T06',
  'T07',
  'T08',
] as const

export type DependencyStoryId = (typeof REQUIRED_DEPENDENCY_STORIES)[number]
export type AcceptanceTrackId = (typeof REQUIRED_ACCEPTANCE_TRACKS)[number]

export type ReleaseCheckStatus =
  'verified' | 'verified-controlled' | 'pending-external' | 'scheduled-post-launch' | 'failed'

export type OwnerDecisionStatus = 'authorized' | 'rejected' | 'pending'

const dependencySchema = z.object({
  storyId: z.enum(REQUIRED_DEPENDENCY_STORIES),
  satisfied: z.literal(true),
  evidencePaths: z.array(z.string().min(1)).min(1),
})

const acceptanceTrackSchema = z.object({
  trackId: z.enum(REQUIRED_ACCEPTANCE_TRACKS),
  status: z.literal('pass'),
  commitSha: z.string().min(7),
  evidencePaths: z.array(z.string().min(1)).min(1),
  summary: z.string().min(1).optional(),
})

const releaseCheckSchema = z.object({
  id: z.string().min(1),
  requirementIds: z.array(z.string()).optional(),
  status: z.enum([
    'verified',
    'verified-controlled',
    'pending-external',
    'scheduled-post-launch',
    'failed',
  ]),
  evidencePaths: z.array(z.string().min(1)).optional(),
  notes: z.string().optional(),
})

const telemetryGateSchema = z.object({
  N13: z.object({
    status: z.literal('verified-controlled'),
    evidencePaths: z.array(z.string().min(1)).min(1),
  }),
  N14: z.object({
    status: z.literal('scheduled-post-launch'),
    evidencePaths: z.array(z.string().min(1)).optional(),
    notes: z.string().optional(),
  }),
  N27: z.object({
    status: z.literal('scheduled-post-launch'),
    evidencePaths: z.array(z.string().min(1)).optional(),
    notes: z.string().optional(),
  }),
})

const ownerDecisionSchema = z.object({
  status: z.enum(['authorized', 'rejected', 'pending']),
  decidedBy: z.string().min(1),
  decidedAt: z.string().datetime(),
  scope: z.string().min(1),
  notes: z.string().min(1),
  trafficOnCustomDomain: z.enum(['pending-external', 'enabled']),
  productionDeployAuthorized: z.boolean(),
  indexingEnabledAfterSignOff: z.boolean(),
})

export const releaseDecisionManifestSchema = z.object({
  manifestVersion: z.literal(1),
  storyId: z.literal('US32'),
  linearIssue: z.string().optional(),
  evaluatedCommitSha: z.string().min(7),
  evaluatedAt: z.string().datetime(),
  postLaunchReviewDate: z.string().date(),
  dependencies: z.array(dependencySchema).length(REQUIRED_DEPENDENCY_STORIES.length),
  acceptanceTracks: z.array(acceptanceTrackSchema).length(REQUIRED_ACCEPTANCE_TRACKS.length),
  releaseChecks: z.array(releaseCheckSchema).min(1),
  telemetryGates: telemetryGateSchema,
  ownerDecision: ownerDecisionSchema,
  protocolPath: z.string().min(1),
})

export type ReleaseDecisionManifest = z.infer<typeof releaseDecisionManifestSchema>

export type ReleaseDecisionEvaluation = {
  status: 'open' | 'closed'
  approved: boolean
  blockers: string[]
  warnings: string[]
}

export type ReleaseDecisionContext = {
  repoRoot: string
  /** Bieżący commit kompilacji — wymagany do zamknięcia odbioru (AC32-N). */
  currentBuildCommitSha?: string
  fileExists?: (absolutePath: string) => boolean
  now?: Date
}

function defaultFileExists(absolutePath: string): boolean {
  return existsSync(absolutePath)
}

function resolveEvidencePath(repoRoot: string, relativePath: string): string {
  const trimmed = relativePath.trim()
  if (isAbsolute(trimmed)) {
    return resolve(trimmed)
  }
  return resolve(repoRoot, trimmed)
}

function normalizeSha(sha: string): string {
  return sha.trim().toLowerCase()
}

function shaMatches(expected: string, actual: string): boolean {
  const e = normalizeSha(expected)
  const a = normalizeSha(actual)
  if (e === a) return true
  return e.startsWith(a) || a.startsWith(e)
}

function parseManifestJson(raw: unknown): ReleaseDecisionManifest {
  return releaseDecisionManifestSchema.parse(raw)
}

export function loadReleaseDecisionManifest(
  manifestPath: string,
  options: { repoRoot?: string } = {},
): ReleaseDecisionManifest {
  const repoRoot = options.repoRoot ?? process.cwd()
  const absoluteManifest = resolveEvidencePath(repoRoot, manifestPath)
  const raw = JSON.parse(readFileSync(absoluteManifest, 'utf8')) as unknown
  return parseManifestJson(raw)
}

export function validateManifestStructure(manifest: unknown): ReleaseDecisionManifest {
  return parseManifestJson(manifest)
}

function collectMissingPaths(
  repoRoot: string,
  paths: string[],
  fileExists: (path: string) => boolean,
  label: string,
  blockers: string[],
): void {
  for (const rel of paths) {
    const abs = resolveEvidencePath(repoRoot, rel)
    if (!fileExists(abs)) {
      blockers.push(`${label}: brak pliku dowodu na dysku: ${rel}`)
    }
  }
}

function isPostLaunchReviewValid(reviewDate: string, evaluatedAt: string, now: Date): boolean {
  const review = new Date(`${reviewDate}T00:00:00.000Z`)
  const evaluated = new Date(evaluatedAt)
  if (Number.isNaN(review.getTime()) || Number.isNaN(evaluated.getTime())) {
    return false
  }
  if (review.getTime() <= evaluated.getTime()) {
    return false
  }
  return review.getTime() > now.getTime() || review.getTime() >= evaluated.getTime()
}

/**
 * Deterministyczna bramka decyzji o wydaniu (US32 / AC32-P,N,B).
 */
export function evaluateReleaseDecision(
  manifest: ReleaseDecisionManifest,
  context: ReleaseDecisionContext,
): ReleaseDecisionEvaluation {
  const blockers: string[] = []
  const warnings: string[] = []
  const fileExists = context.fileExists ?? defaultFileExists
  const repoRoot = context.repoRoot
  const now = context.now ?? new Date()

  const dependencyIds = new Set(manifest.dependencies.map((d) => d.storyId))
  for (const required of REQUIRED_DEPENDENCY_STORIES) {
    if (!dependencyIds.has(required)) {
      blockers.push(`Zależność ${required} nie jest wpisana w manifeście.`)
    }
  }

  for (const dep of manifest.dependencies) {
    if (!dep.satisfied) {
      blockers.push(`Zależność ${dep.storyId} nie jest oznaczona jako spełniona.`)
    }
    collectMissingPaths(repoRoot, dep.evidencePaths, fileExists, dep.storyId, blockers)
  }

  const trackIds = new Set(manifest.acceptanceTracks.map((t) => t.trackId))
  for (const required of REQUIRED_ACCEPTANCE_TRACKS) {
    if (!trackIds.has(required)) {
      blockers.push(`Brak wpisu dla próby przekrojowej ${required}.`)
    }
  }

  for (const track of manifest.acceptanceTracks) {
    if (track.status !== 'pass') {
      blockers.push(`Próba ${track.trackId} nie ma statusu pass.`)
    }
    if (track.evidencePaths.length === 0) {
      blockers.push(`Próba ${track.trackId}: pusta lista dowodów.`)
    }
    if (!shaMatches(manifest.evaluatedCommitSha, track.commitSha)) {
      blockers.push(
        `Próba ${track.trackId}: commit dowodu (${track.commitSha}) nie zgadza się z ocenianym ${manifest.evaluatedCommitSha}.`,
      )
    }
    collectMissingPaths(repoRoot, track.evidencePaths, fileExists, track.trackId, blockers)
  }

  if (context.currentBuildCommitSha !== undefined) {
    if (!shaMatches(manifest.evaluatedCommitSha, context.currentBuildCommitSha)) {
      blockers.push(
        `AC32-N: bieżąca kompilacja (${context.currentBuildCommitSha}) różni się od ocenianego commita ${manifest.evaluatedCommitSha}; ponów dotknięte próby i zaktualizuj dowody.`,
      )
    }
  }

  for (const check of manifest.releaseChecks) {
    if (check.status === 'failed') {
      blockers.push(`Kontrola wydania ${check.id}: status failed.`)
    }
    if (check.evidencePaths?.length) {
      collectMissingPaths(repoRoot, check.evidencePaths, fileExists, check.id, blockers)
    }
  }

  if (manifest.telemetryGates.N13.status !== 'verified-controlled') {
    blockers.push('N13 musi mieć status verified-controlled przed premierą.')
  }
  collectMissingPaths(
    repoRoot,
    manifest.telemetryGates.N13.evidencePaths,
    fileExists,
    'N13',
    blockers,
  )

  if (manifest.telemetryGates.N14.status !== 'scheduled-post-launch') {
    blockers.push(
      'N14 nie może być oznaczone jako zweryfikowane na żywym ruchu przed premierą (wymagane scheduled-post-launch).',
    )
  }
  if (manifest.telemetryGates.N27.status !== 'scheduled-post-launch') {
    blockers.push(
      'N27 nie może być oznaczone jako zweryfikowane na żywym ruchu przed premierą (wymagane scheduled-post-launch).',
    )
  }

  if (!isPostLaunchReviewValid(manifest.postLaunchReviewDate, manifest.evaluatedAt, now)) {
    blockers.push(
      `AC32-B: postLaunchReviewDate (${manifest.postLaunchReviewDate}) musi być poprawną datą ISO ściśle po evaluatedAt (${manifest.evaluatedAt}).`,
    )
  }

  collectMissingPaths(repoRoot, [manifest.protocolPath], fileExists, 'protokół US32', blockers)

  if (manifest.ownerDecision.status !== 'authorized') {
    blockers.push(
      `Decyzja właściciela ma status ${manifest.ownerDecision.status}; wymagane authorized.`,
    )
  }

  if (!manifest.ownerDecision.productionDeployAuthorized) {
    blockers.push('Właściciel nie autoryzował wdrożenia kandydata produkcyjnego.')
  }

  if (
    manifest.ownerDecision.trafficOnCustomDomain === 'enabled' &&
    manifest.releaseChecks.some(
      (c) => c.id === 'custom-domain-dns' && c.status === 'pending-external',
    )
  ) {
    blockers.push(
      'Niespójność: ruch na domenie własnej oznaczony jako enabled, podczas gdy DNS ma status pending-external.',
    )
  }

  const dnsPending = manifest.releaseChecks.find((c) => c.id === 'custom-domain-dns')
  if (dnsPending?.status === 'pending-external') {
    warnings.push(
      'Domena zakrzewski.ai: DNS NXDOMAIN — ruch na własnej domenie po konfiguracji rekordów u dostawcy.',
    )
  }

  const approved = blockers.length === 0
  return {
    status: approved ? 'closed' : 'open',
    approved,
    blockers,
    warnings,
  }
}

export function assertReleaseDecisionApproved(
  manifest: ReleaseDecisionManifest,
  context: ReleaseDecisionContext,
): ReleaseDecisionEvaluation {
  const result = evaluateReleaseDecision(manifest, context)
  return result
}
