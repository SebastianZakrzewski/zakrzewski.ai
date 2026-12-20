import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  evaluateReleaseDecision,
  loadReleaseDecisionManifest,
  validateManifestStructure,
  type ReleaseDecisionManifest,
} from '../src/lib/release-decision.ts'

const REPO_ROOT = process.cwd()
const MANIFEST_REL = 'docs/evidence/us32-release-decision-manifest.json'
const PROTOCOL_REL = 'docs/evidence/us32-release-decision-protocol.md'
const BASE_COMMIT = '7cb84ee51d56867f382e726afac59210202882f0'

function loadFixtureManifest(): ReleaseDecisionManifest {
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

describe('US32 · Decyzja o wydaniu', () => {
  it('ładuje manifest i każdy wskazany plik dowodu istnieje na dysku', () => {
    const manifest = loadFixtureManifest()
    expect(manifest.evaluatedCommitSha).toBe(BASE_COMMIT)
    for (const rel of allManifestEvidencePaths(manifest)) {
      expect(readFileSync(join(REPO_ROOT, rel), 'utf8').length, rel).toBeGreaterThan(0)
    }
  })

  it('AC32-P: kandydat z pełnymi dowodami i zgodnym commitem przechodzi bramkę', () => {
    const manifest = loadFixtureManifest()
    const result = evaluateReleaseDecision(manifest, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: BASE_COMMIT,
      now: new Date('2026-12-20T18:00:00.000Z'),
    })
    expect(result.approved).toBe(true)
    expect(result.status).toBe('closed')
    expect(result.blockers).toEqual([])
  })

  it('AC32-N: brak lub niepowodzenie T05 utrzymuje odbiór otwarty', () => {
    const manifest = loadFixtureManifest()
    const withoutT05: ReleaseDecisionManifest = {
      ...manifest,
      acceptanceTracks: manifest.acceptanceTracks.filter((t) => t.trackId !== 'T05'),
    }
    const resultMissing = evaluateReleaseDecision(withoutT05, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: BASE_COMMIT,
    })
    expect(resultMissing.approved).toBe(false)
    expect(resultMissing.status).toBe('open')
    expect(resultMissing.blockers.some((b) => b.includes('T05'))).toBe(true)

    const failedT05: ReleaseDecisionManifest = {
      ...manifest,
      acceptanceTracks: manifest.acceptanceTracks.map((t) =>
        t.trackId === 'T05' ? { ...t, status: 'fail' as never } : t,
      ),
    }
    expect(() => validateManifestStructure(failedT05)).toThrow()
  })

  it('AC32-N: rozjazd currentBuildCommitSha po poprawce blokuje akceptację', () => {
    const manifest = loadFixtureManifest()
    const result = evaluateReleaseDecision(manifest, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    })
    expect(result.approved).toBe(false)
    expect(result.blockers.some((b) => b.includes('AC32-N'))).toBe(true)
    expect(result.blockers.some((b) => b.includes('aaaaaaaa'))).toBe(true)
  })

  it('AC32-N: wskazanie nieistniejącego pliku dowodu kończy się blokadą', () => {
    const manifest = loadFixtureManifest()
    const tampered: ReleaseDecisionManifest = {
      ...manifest,
      acceptanceTracks: manifest.acceptanceTracks.map((t) =>
        t.trackId === 'T05' ? { ...t, evidencePaths: ['docs/evidence/nie-istnieje-t05.json'] } : t,
      ),
    }
    const result = evaluateReleaseDecision(tampered, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: BASE_COMMIT,
    })
    expect(result.approved).toBe(false)
    expect(result.blockers.some((b) => b.includes('T05') && b.includes('nie-istnieje'))).toBe(true)
  })

  it('AC32-B: N13 kontrolowane + N14/N27 po premierze z datą przeglądu przechodzą', () => {
    const manifest = loadFixtureManifest()
    const result = evaluateReleaseDecision(manifest, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: BASE_COMMIT,
      now: new Date('2026-12-21T00:00:00.000Z'),
    })
    expect(result.approved).toBe(true)
    expect(manifest.telemetryGates.N13.status).toBe('verified-controlled')
    expect(manifest.telemetryGates.N14.status).toBe('scheduled-post-launch')
    expect(manifest.telemetryGates.N27.status).toBe('scheduled-post-launch')
    expect(manifest.postLaunchReviewDate).toBe('2027-01-20')
  })

  it('AC32-B: fałszywe verified na N14 przed premierą jest odrzucane', () => {
    const manifest = loadFixtureManifest()
    const bad: ReleaseDecisionManifest = {
      ...manifest,
      telemetryGates: {
        ...manifest.telemetryGates,
        N14: { status: 'verified' as never, evidencePaths: [] },
      },
    }
    expect(() => validateManifestStructure(bad)).toThrow()

    const noReviewDate: ReleaseDecisionManifest = {
      ...manifest,
      postLaunchReviewDate: '2026-12-19',
    }
    const result = evaluateReleaseDecision(noReviewDate, {
      repoRoot: REPO_ROOT,
      currentBuildCommitSha: BASE_COMMIT,
    })
    expect(result.approved).toBe(false)
    expect(result.blockers.some((b) => b.includes('AC32-B'))).toBe(true)
  })

  it('protokół synchronizuje commit, T01–T08 i datę przeglądu z manifestem', () => {
    const manifest = loadFixtureManifest()
    const protocol = readFileSync(join(REPO_ROOT, PROTOCOL_REL), 'utf8')
    expect(protocol).toContain(BASE_COMMIT)
    expect(protocol).toContain('2027-01-20')
    for (const track of ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08']) {
      expect(protocol, track).toContain(track)
    }
    expect(protocol).toContain(manifest.linearIssue ?? 'SEL-261')
  })
})
