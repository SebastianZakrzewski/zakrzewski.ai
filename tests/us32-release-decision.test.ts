import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  REQUIRED_RELEASE_CHECK_IDS,
  evaluateReleaseDecision,
  isPostLaunchReviewValid,
  isValidCommitSha,
  loadReleaseDecisionManifest,
  validateManifestStructure,
  type ReleaseDecisionManifest,
} from '../src/lib/release-decision.ts'

const REPO_ROOT = process.cwd()
const MANIFEST_REL = 'docs/evidence/us32-release-decision-manifest.json'
const PROTOCOL_REL = 'docs/evidence/us32-release-decision-protocol.md'
const HISTORII_CSV = 'docs/zakrzewski-ai-odbior-historii.csv'
const NFR_CSV = 'docs/zakrzewski-ai-odbior-nfr.csv'
const US32_NFR_IDS = ['N13', 'N14', 'N15', 'N16', 'N17', 'N18', 'N19', 'N20', 'N22', 'N27']
const AC32_ALLOWED_STATUSES = new Set(['Niewykonany', 'Zaliczony', 'Niezaliczony', 'Zablokowany'])

/** Pełny 40-znakowy SHA wyłącznie na potrzeby syntetycznego AC32-P w teście. */
const SYNTHETIC_RELEASE_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'

function currentGitHead(): string {
  return execSync('git rev-parse HEAD', { encoding: 'utf8', cwd: REPO_ROOT }).trim()
}

function loadCommittedManifest(): ReleaseDecisionManifest {
  return loadReleaseDecisionManifest(MANIFEST_REL, { repoRoot: REPO_ROOT })
}

function allManifestEvidencePaths(manifest: ReleaseDecisionManifest): string[] {
  const paths = new Set<string>()
  paths.add(manifest.protocolPath)
  for (const dep of manifest.dependencies) {
    for (const p of dep.evidencePaths) paths.add(p)
  }
  for (const track of manifest.acceptanceTracks) {
    for (const p of track.evidencePaths) paths.add(p)
  }
  for (const check of manifest.releaseChecks) {
    for (const p of check.evidencePaths ?? []) paths.add(p)
  }
  for (const p of manifest.telemetryGates.N13.evidencePaths) paths.add(p)
  for (const p of manifest.telemetryGates.N14.evidencePaths ?? []) paths.add(p)
  for (const p of manifest.telemetryGates.N27.evidencePaths ?? []) paths.add(p)
  return [...paths]
}

function buildAc32PositiveManifest(): ReleaseDecisionManifest {
  const base = loadCommittedManifest()
  const verifiedChecks = REQUIRED_RELEASE_CHECK_IDS.map((id) => {
    const existing = base.releaseChecks.find((c) => c.id === id)
    return {
      id,
      requirementIds: existing?.requirementIds,
      status: 'verified' as const,
      evidencePaths: existing?.evidencePaths?.length ? existing.evidencePaths : [base.protocolPath],
      notes: existing?.notes,
    }
  })

  return {
    ...base,
    evaluatedCommitSha: SYNTHETIC_RELEASE_SHA,
    evaluatedAt: '2026-12-20T11:30:00.000Z',
    postLaunchReviewDate: '2027-01-20',
    dependencies: base.dependencies.map((dep) => ({
      ...dep,
      satisfied: true,
      blockerNotes: undefined,
    })),
    acceptanceTracks: base.acceptanceTracks.map((track) => ({
      ...track,
      commitSha: SYNTHETIC_RELEASE_SHA,
    })),
    releaseChecks: verifiedChecks,
    ownerDecision: {
      ...base.ownerDecision,
      status: 'authorized',
      productionDeployAuthorized: true,
      indexingEnabledAfterSignOff: true,
      trafficOnCustomDomain: 'enabled',
      notes: 'Syntetyczna zgoda na potrzeby testu AC32-P.',
    },
  }
}

function evalContext(sha: string, now?: Date) {
  return {
    repoRoot: REPO_ROOT,
    currentBuildCommitSha: sha,
    now: now ?? new Date('2026-12-21T00:00:00.000Z'),
  }
}

describe('US32 · Decyzja o wydaniu', () => {
  it('zatwierdzony manifest: pliki dowodów istnieją, N13/N14/N27 i bramka otwarta (pending)', () => {
    const manifest = loadCommittedManifest()
    expect(manifest.ownerDecision.status).toBe('pending')
    expect(manifest.postLaunchReviewDate).toBe('2027-01-20')

    for (const rel of allManifestEvidencePaths(manifest)) {
      expect(readFileSync(join(REPO_ROOT, rel), 'utf8').length, rel).toBeGreaterThan(0)
    }

    const result = evaluateReleaseDecision(manifest, evalContext(currentGitHead()))
    expect(result.approved).toBe(false)
    expect(result.status).toBe('open')
    expect(result.blockers.length).toBeGreaterThan(0)
    expect(result.blockers.some((b) => b.includes('pending'))).toBe(true)
    expect(result.blockers.some((b) => b.includes('US24') || b.includes('US31'))).toBe(true)
  })

  it('AC32-P: kompletny kandydat syntetyczny z authorized zamyka bramkę', () => {
    const manifest = buildAc32PositiveManifest()
    const parsed = validateManifestStructure(manifest)
    const result = evaluateReleaseDecision(parsed, evalContext(SYNTHETIC_RELEASE_SHA))
    expect(result.approved).toBe(true)
    expect(result.status).toBe('closed')
    expect(result.blockers).toEqual([])
  })

  it('AC32-N: brak T05, fail T05, SHA, ścieżki, N13, releaseChecks, duplikaty trackId', () => {
    const manifest = loadCommittedManifest()
    const sha = manifest.evaluatedCommitSha

    const withoutT05: ReleaseDecisionManifest = {
      ...manifest,
      acceptanceTracks: manifest.acceptanceTracks.filter((t) => t.trackId !== 'T05'),
    }
    expect(
      evaluateReleaseDecision(withoutT05, evalContext(sha)).blockers.some((b) => b.includes('T05')),
    ).toBe(true)

    expect(() =>
      validateManifestStructure({
        ...manifest,
        acceptanceTracks: manifest.acceptanceTracks.map((t) =>
          t.trackId === 'T05' ? { ...t, status: 'fail' } : t,
        ),
      }),
    ).toThrow()

    for (const badSha of ['', '7', 'short-sha-not-40-chars-abcdefghijklmn']) {
      const result = evaluateReleaseDecision(manifest, {
        repoRoot: REPO_ROOT,
        currentBuildCommitSha: badSha,
      })
      expect(result.approved).toBe(false)
      expect(result.blockers.some((b) => b.includes('AC32-N'))).toBe(true)
    }

    const mismatch = evaluateReleaseDecision(manifest, evalContext(SYNTHETIC_RELEASE_SHA))
    expect(mismatch.approved).toBe(false)
    expect(mismatch.blockers.some((b) => b.includes('AC32-N'))).toBe(true)

    const missingFile: ReleaseDecisionManifest = {
      ...manifest,
      acceptanceTracks: manifest.acceptanceTracks.map((t) =>
        t.trackId === 'T05' ? { ...t, evidencePaths: ['docs/evidence/nie-istnieje-t05.json'] } : t,
      ),
    }
    expect(
      evaluateReleaseDecision(missingFile, evalContext(sha)).blockers.some((b) =>
        b.includes('nie-istnieje'),
      ),
    ).toBe(true)

    const emptyN13: ReleaseDecisionManifest = {
      ...manifest,
      telemetryGates: {
        ...manifest.telemetryGates,
        N13: { ...manifest.telemetryGates.N13, evidencePaths: [] },
      },
    }
    expect(evaluateReleaseDecision(emptyN13, evalContext(sha)).approved).toBe(false)

    const dummyChecks: ReleaseDecisionManifest = {
      ...manifest,
      releaseChecks: [{ id: 'dummy', status: 'verified', evidencePaths: [manifest.protocolPath] }],
    }
    expect(evaluateReleaseDecision(dummyChecks, evalContext(sha)).approved).toBe(false)

    const dupTracks: ReleaseDecisionManifest = {
      ...manifest,
      acceptanceTracks: [
        ...manifest.acceptanceTracks,
        { ...manifest.acceptanceTracks[0], trackId: 'T01' },
      ],
    }
    expect(() => validateManifestStructure(dupTracks)).toThrow()
  })

  it('AC32-B: data przeglądu w przyszłości oraz odrzucenie przeszłej daty względem now', () => {
    const manifest = loadCommittedManifest()
    expect(
      isPostLaunchReviewValid(
        '2027-01-20',
        manifest.evaluatedAt,
        new Date('2026-12-21T00:00:00.000Z'),
      ),
    ).toBe(true)

    const pastReview: ReleaseDecisionManifest = {
      ...manifest,
      postLaunchReviewDate: '2026-12-21',
    }
    const rejected = evaluateReleaseDecision(pastReview, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: manifest.evaluatedCommitSha,
      now: new Date('2027-02-01T00:00:00.000Z'),
    })
    expect(rejected.approved).toBe(false)
    expect(rejected.blockers.some((b) => b.includes('AC32-B'))).toBe(true)

    expect(() =>
      validateManifestStructure({
        ...manifest,
        telemetryGates: {
          ...manifest.telemetryGates,
          N14: { status: 'verified', evidencePaths: [] },
        },
      }),
    ).toThrow()
  })

  it('isValidCommitSha wymaga dokładnie 40 znaków hex', () => {
    expect(isValidCommitSha(SYNTHETIC_RELEASE_SHA)).toBe(true)
    expect(isValidCommitSha('')).toBe(false)
    expect(isValidCommitSha('7')).toBe(false)
  })

  it('protokół synchronizuje commit, T01–T08 i datę przeglądu', () => {
    const manifest = loadCommittedManifest()
    const protocol = readFileSync(join(REPO_ROOT, PROTOCOL_REL), 'utf8')
    expect(protocol).toContain(manifest.evaluatedCommitSha)
    expect(protocol).toContain('2027-01-20')
    expect(protocol).toContain('pending')
    for (const track of ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08']) {
      expect(protocol, track).toContain(track)
    }
  })

  it('wiersze US32 w odbior-historii.csv mają 19 kolumn i dozwolony status', () => {
    const header = readFileSync(join(REPO_ROOT, HISTORII_CSV), 'utf8').split('\n')[0]
    const expectedCols = header!.split(';').length
    expect(expectedCols).toBe(19)

    const rows = readFileSync(join(REPO_ROOT, HISTORII_CSV), 'utf8')
      .split('\n')
      .filter((line) => line.includes(';US32;') && line.includes(';AC32-'))

    expect(rows.length).toBe(3)
    for (const row of rows) {
      const cols = row.split(';')
      expect(cols.length, row).toBe(19)
      const status = cols[11]
      expect(AC32_ALLOWED_STATUSES.has(status ?? ''), status).toBe(true)
      expect(cols[17]).toBe('docs/evidence/us32-release-decision-protocol.md')
    }
  })

  it('wiersze NFR US32 w odbior-nfr.csv mają dokładnie 14 kolumn', () => {
    const header = readFileSync(join(REPO_ROOT, NFR_CSV), 'utf8').split('\n')[0]
    expect(header!.split(';').length).toBe(14)

    const byId = new Map<string, string>()
    for (const line of readFileSync(join(REPO_ROOT, NFR_CSV), 'utf8').split('\n')) {
      const id = line.split(';')[0]
      if (US32_NFR_IDS.includes(id)) byId.set(id, line)
    }
    expect(byId.size).toBe(US32_NFR_IDS.length)

    for (const id of US32_NFR_IDS) {
      const row = byId.get(id)
      expect(row, id).toBeTruthy()
      const cols = row!.split(';')
      expect(cols.length, id).toBe(14)
      expect(cols[0]).toBe(id)
      expect(cols[13]?.length, `${id} uwagi`).toBeGreaterThan(0)
    }
  })
})
