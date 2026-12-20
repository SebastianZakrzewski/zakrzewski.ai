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

/** Wymagane kontrole wydania US32 (brak którejkolwiek odrzuca manifest). */
export const REQUIRED_RELEASE_CHECK_IDS = [
  'N20-privacy-telemetry',
  'N15-html-without-js',
  'N16-indexing-rss-sitemap',
  'N17-draft-isolation',
  'N18-change-control',
  'N19-https-security-headers',
  'N22-ci-release-gate',
  'https-redirects',
  'robots-sitemap-production-config',
  'custom-domain-dns',
] as const

export type DependencyStoryId = (typeof REQUIRED_DEPENDENCY_STORIES)[number]
export type AcceptanceTrackId = (typeof REQUIRED_ACCEPTANCE_TRACKS)[number]
export type RequiredReleaseCheckId = (typeof REQUIRED_RELEASE_CHECK_IDS)[number]

export type ReleaseCheckStatus =
  'verified' | 'verified-controlled' | 'pending-external' | 'scheduled-post-launch' | 'failed'

export type OwnerDecisionStatus = 'authorized' | 'rejected' | 'pending'

export const COMMIT_SHA_PATTERN = /^[0-9a-f]{40}$/

const commitShaSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase())
  .refine((value) => COMMIT_SHA_PATTERN.test(value), {
    message: 'Commit SHA musi mieć dokładnie 40 znaków hex (lowercase).',
  })

const dependencySchema = z.object({
  storyId: z.enum(REQUIRED_DEPENDENCY_STORIES),
  satisfied: z.boolean(),
  evidencePaths: z.array(z.string().min(1)).min(1),
  blockerNotes: z.string().min(1).optional(),
})

const acceptanceTrackSchema = z.object({
  trackId: z.enum(REQUIRED_ACCEPTANCE_TRACKS),
  status: z.literal('pass'),
  commitSha: commitShaSchema,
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

const manifestObjectSchema = z.object({
  manifestVersion: z.literal(1),
  storyId: z.literal('US32'),
  linearIssue: z.string().optional(),
  evaluatedCommitSha: commitShaSchema,
  evaluatedAt: z.string().datetime(),
  postLaunchReviewDate: z.string().date(),
  dependencies: z.array(dependencySchema).length(REQUIRED_DEPENDENCY_STORIES.length),
  acceptanceTracks: z.array(acceptanceTrackSchema).length(REQUIRED_ACCEPTANCE_TRACKS.length),
  releaseChecks: z.array(releaseCheckSchema).min(1),
  telemetryGates: telemetryGateSchema,
  ownerDecision: ownerDecisionSchema,
  protocolPath: z.string().min(1),
})

export const releaseDecisionManifestSchema = manifestObjectSchema.superRefine((data, ctx) => {
  const trackIds = data.acceptanceTracks.map((track) => track.trackId)
  const seenTracks = new Set<string>()
  for (const id of trackIds) {
    if (seenTracks.has(id)) {
      ctx.addIssue({
        code: 'custom',
        message: `Duplikat trackId w acceptanceTracks: ${id}`,
      })
    }
    seenTracks.add(id)
  }
  for (const required of REQUIRED_ACCEPTANCE_TRACKS) {
    if (!seenTracks.has(required)) {
      ctx.addIssue({
        code: 'custom',
        message: `Brak wymaganego trackId: ${required}`,
      })
    }
  }

  if (data.telemetryGates.N13.evidencePaths.length === 0) {
    ctx.addIssue({
      code: 'custom',
      message: 'telemetryGates.N13.evidencePaths nie może być puste.',
    })
  }
})

export type ReleaseDecisionManifest = z.infer<typeof manifestObjectSchema>

export type ReleaseDecisionEvaluation = {
  status: 'open' | 'closed'
  approved: boolean
  blockers: string[]
  warnings: string[]
}

export type ReleaseDecisionContext = {
  repoRoot: string
  /** Bieżący commit kompilacji — wymagany (AC32-N). */
  currentBuildCommitSha: string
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

export function normalizeCommitSha(sha: string): string {
  return sha.trim().toLowerCase()
}

export function isValidCommitSha(sha: string): boolean {
  return COMMIT_SHA_PATTERN.test(normalizeCommitSha(sha))
}

export function shaMatchesExact(expected: string, actual: string): boolean {
  return normalizeCommitSha(expected) === normalizeCommitSha(actual)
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

export function isPostLaunchReviewValid(
  reviewDate: string,
  evaluatedAt: string,
  now: Date,
): boolean {
  const reviewMs = new Date(`${reviewDate}T00:00:00.000Z`).getTime()
  const evaluatedAtMs = new Date(evaluatedAt).getTime()
  const nowMs = now.getTime()
  if (Number.isNaN(reviewMs) || Number.isNaN(evaluatedAtMs) || Number.isNaN(nowMs)) {
    return false
  }
  return reviewMs > evaluatedAtMs && reviewMs > nowMs
}

function validateCurrentBuildSha(currentBuildCommitSha: string, blockers: string[]): void {
  const normalized = normalizeCommitSha(currentBuildCommitSha)
  if (!normalized || !COMMIT_SHA_PATTERN.test(normalized)) {
    blockers.push(
      'AC32-N: currentBuildCommitSha jest wymagany i musi mieć dokładnie 40 znaków hex (np. pełny git rev-parse HEAD).',
    )
  }
}

function assertUniqueTrackIds(manifest: ReleaseDecisionManifest, blockers: string[]): void {
  const seen = new Set<string>()
  for (const track of manifest.acceptanceTracks) {
    if (seen.has(track.trackId)) {
      blockers.push(`Duplikat trackId w manifeście: ${track.trackId}`)
    }
    seen.add(track.trackId)
  }
}

function assertRequiredReleaseChecks(manifest: ReleaseDecisionManifest, blockers: string[]): void {
  const byId = new Map(manifest.releaseChecks.map((check) => [check.id, check]))
  for (const requiredId of REQUIRED_RELEASE_CHECK_IDS) {
    if (!byId.has(requiredId)) {
      blockers.push(`Brak wymaganej kontroli wydania: ${requiredId}`)
    }
  }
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

  if (!isValidCommitSha(manifest.evaluatedCommitSha)) {
    blockers.push('evaluatedCommitSha musi mieć dokładnie 40 znaków hex.')
  }

  validateCurrentBuildSha(context.currentBuildCommitSha, blockers)
  if (
    blockers.length === 0 &&
    isValidCommitSha(manifest.evaluatedCommitSha) &&
    isValidCommitSha(context.currentBuildCommitSha) &&
    !shaMatchesExact(manifest.evaluatedCommitSha, context.currentBuildCommitSha)
  ) {
    blockers.push(
      `AC32-N: bieżąca kompilacja (${context.currentBuildCommitSha}) różni się od ocenianego commita ${manifest.evaluatedCommitSha}; ponów dotknięte próby i zaktualizuj dowody.`,
    )
  }

  assertUniqueTrackIds(manifest, blockers)
  assertRequiredReleaseChecks(manifest, blockers)

  const dependencyIds = new Set(manifest.dependencies.map((d) => d.storyId))
  for (const required of REQUIRED_DEPENDENCY_STORIES) {
    if (!dependencyIds.has(required)) {
      blockers.push(`Zależność ${required} nie jest wpisana w manifeście.`)
    }
  }

  for (const dep of manifest.dependencies) {
    if (!dep.satisfied) {
      const note = dep.blockerNotes ? ` (${dep.blockerNotes})` : ''
      blockers.push(`Zależność ${dep.storyId} nie jest spełniona${note}.`)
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
    if (!isValidCommitSha(track.commitSha)) {
      blockers.push(`Próba ${track.trackId}: nieprawidłowy commitSha.`)
    } else if (!shaMatchesExact(manifest.evaluatedCommitSha, track.commitSha)) {
      blockers.push(
        `Próba ${track.trackId}: commit dowodu (${track.commitSha}) nie zgadza się z ocenianym ${manifest.evaluatedCommitSha}.`,
      )
    }
    collectMissingPaths(repoRoot, track.evidencePaths, fileExists, track.trackId, blockers)
  }

  const checksById = new Map(manifest.releaseChecks.map((check) => [check.id, check]))
  for (const requiredId of REQUIRED_RELEASE_CHECK_IDS) {
    const check = checksById.get(requiredId)
    if (!check) continue

    if (check.status === 'failed') {
      blockers.push(`Kontrola wydania ${check.id}: status failed.`)
    }
    if (check.status === 'pending-external') {
      blockers.push(
        `Kontrola wydania ${check.id}: status pending-external — odbiór otwarty do weryfikacji zewnętrznej.`,
      )
    }
    if (check.status === 'verified' || check.status === 'verified-controlled') {
      const paths = check.evidencePaths ?? []
      if (paths.length === 0) {
        blockers.push(
          `Kontrola wydania ${check.id}: verified wymaga co najmniej jednego evidencePaths.`,
        )
      } else {
        collectMissingPaths(repoRoot, paths, fileExists, check.id, blockers)
      }
    } else if (check.evidencePaths?.length) {
      collectMissingPaths(repoRoot, check.evidencePaths, fileExists, check.id, blockers)
    }
  }

  for (const check of manifest.releaseChecks) {
    if (!REQUIRED_RELEASE_CHECK_IDS.includes(check.id as RequiredReleaseCheckId)) {
      if (check.status === 'failed') {
        blockers.push(`Kontrola wydania ${check.id}: status failed.`)
      }
      if (check.evidencePaths?.length) {
        collectMissingPaths(repoRoot, check.evidencePaths, fileExists, check.id, blockers)
      }
    }
  }

  if (manifest.telemetryGates.N13.status !== 'verified-controlled') {
    blockers.push('N13 musi mieć status verified-controlled przed premierą.')
  }
  if (manifest.telemetryGates.N13.evidencePaths.length === 0) {
    blockers.push('N13: pusta lista dowodów (telemetryGates.N13.evidencePaths).')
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
      `AC32-B: postLaunchReviewDate (${manifest.postLaunchReviewDate}) musi być ściśle po evaluatedAt (${manifest.evaluatedAt}) oraz po bieżącym czasie oceny.`,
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
    checksById.get('custom-domain-dns')?.status === 'pending-external'
  ) {
    blockers.push(
      'Niespójność: ruch na domenie własnej oznaczony jako enabled, podczas gdy DNS ma status pending-external.',
    )
  }

  const dnsPending = checksById.get('custom-domain-dns')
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
  return evaluateReleaseDecision(manifest, context)
}
