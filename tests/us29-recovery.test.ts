import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import {
  generateAssetManifest,
  verifyAssetManifest,
  writeAssetManifest,
} from '../scripts/recovery/asset-manifest.mjs'
import {
  buildReleaseArtifacts,
  releaseFingerprintsMatch,
} from '../scripts/recovery/release-snapshot.mjs'
import { runUs29N24RollbackDrill } from '../scripts/recovery/n24-rollback-drill-core.mjs'
import {
  RPO_LIMIT_MS,
  RTO_LIMIT_MS,
  createIndependentBackupBundle,
  repackArchiveWithIllustrationFault,
  verifyExtractedBackupChecksums,
  runUs29N25RestoreDrill,
} from '../scripts/recovery/n25-restore-drill-core.mjs'
import { verifySearchIndexRecord } from '../scripts/recovery/http-probe.mjs'

const T05 = join(process.cwd(), 'tests/fixtures/t05-posts')

type ChecksumMismatch = { path: string; kind: string }
type N24Report = {
  ok: boolean
  rollback: { bWasDifferentBeforeRollback: boolean; fingerprintsMatchReleaseA: boolean }
  redeployGate: {
    gitRootCauseFixRequired: boolean
    affectedPath: string
    ok: boolean
    blockedWithoutFix: boolean
    allowedAfterFix: boolean
  }
  releases: { A: { searchIndexHash: string }; B: { searchIndexHash: string } }
}
type N25Report = {
  ok: boolean
  checksum: { ok: boolean; mismatches: ChecksumMismatch[] }
  restore: unknown
  rpo: { withinLimit: boolean; backupAgeMs: number }
  rto?: { withinLimit: boolean; restoreDurationMs: number }
  limitBreach?: { rpo?: boolean }
}

describe('US29 · Cofnięcie i odtworzenie', () => {
  it('AC29-P / N24: cofnięcie wydania B → A przywraca fingerprint i bramkę Git', async () => {
    const report = (await runUs29N24RollbackDrill({
      includeHttpProbe: false,
    })) as N24Report
    expect(report.ok).toBe(true)
    expect(report.rollback.bWasDifferentBeforeRollback).toBe(true)
    expect(report.rollback.fingerprintsMatchReleaseA).toBe(true)
    expect(report.redeployGate.gitRootCauseFixRequired).toBe(true)
    expect(report.redeployGate.blockedWithoutFix).toBe(true)
    expect(report.redeployGate.allowedAfterFix).toBe(true)
    expect(report.redeployGate.ok).toBe(true)
    expect(report.releases.A.searchIndexHash).not.toBe(report.releases.B.searchIndexHash)
  })

  it('AC29-N: uszkodzona ilustracja w archiwum tar jest wykrywana przed startem aplikacji', async () => {
    const report = (await runUs29N25RestoreDrill({
      corruptIllustration: true,
      includeHttpProbe: false,
    })) as N25Report
    expect(report.ok).toBe(true)
    expect(report.checksum.ok).toBe(false)
    const hashMismatch = report.checksum.mismatches.find((m) => m.kind === 'hash')
    expect(hashMismatch?.path).toBe('content/posts/publikacja-alfa/okladka.webp')
    expect(report.restore).toMatchObject({
      skipped: true,
      reason: 'checksum_failure_blocks_restore',
    })
  })

  it('AC29-N: brakująca ilustracja w archiwum tar jest wykrywana', async () => {
    const report = (await runUs29N25RestoreDrill({
      missingIllustration: true,
      includeHttpProbe: false,
    })) as N25Report
    expect(report.ok).toBe(true)
    expect(report.checksum.ok).toBe(false)
    const missing = report.checksum.mismatches.find((m) => m.kind === 'missing')
    expect(missing?.path).toBe('content/posts/publikacja-alfa/okladka.webp')
  })

  it('AC29-B / N25: wykaz kopii, RPO ≤ 24 h i RTO ≤ 4 h (bez pełnej kompilacji w teście)', async () => {
    const report = (await runUs29N25RestoreDrill({
      backupAgeMs: 2 * 60 * 60 * 1000,
      skipBuild: true,
      includeHttpProbe: false,
    })) as N25Report
    expect(report.checksum.ok).toBe(true)
    expect(report.rpo.withinLimit).toBe(true)
    expect(report.rpo.backupAgeMs).toBeLessThanOrEqual(RPO_LIMIT_MS)
    expect(report.rto?.withinLimit).toBe(true)
    expect(report.rto?.restoreDurationMs ?? 0).toBeLessThanOrEqual(RTO_LIMIT_MS)
    expect(report.ok).toBe(true)
  })

  it('AC29-B: RPO dokładnie 24 h jest w limicie', async () => {
    const report = (await runUs29N25RestoreDrill({
      backupAgeMs: RPO_LIMIT_MS,
      skipBuild: true,
      includeHttpProbe: false,
    })) as N25Report
    expect(report.rpo.withinLimit).toBe(true)
    expect(report.ok).toBe(true)
  })

  it('RPO: przekroczenie 24 h jest raportowane', async () => {
    const report = (await runUs29N25RestoreDrill({
      backupAgeMs: RPO_LIMIT_MS + 1,
      skipBuild: true,
      includeHttpProbe: false,
    })) as N25Report
    expect(report.rpo.withinLimit).toBe(false)
    expect(report.limitBreach?.rpo).toBe(true)
    expect(report.ok).toBe(false)
  })

  it('repackArchiveWithIllustrationFault mutuje plik wewnątrz tar', async () => {
    const base = mkdtempSync(join(tmpdir(), 'us29-tar-'))
    try {
      const bundleDir = join(base, 'bundle')
      const { archivePath, manifestPath } = await createIndependentBackupBundle(
        process.cwd(),
        bundleDir,
        T05,
      )
      const corruptTar = join(base, 'corrupt.tar')
      repackArchiveWithIllustrationFault(archivePath, corruptTar, 'corrupt')
      const extractDir = join(base, 'extract')
      const failed = await verifyExtractedBackupChecksums(corruptTar, manifestPath, extractDir)
      expect(failed.ok).toBe(false)
      expect(failed.mismatches.some((m) => m.path.endsWith('okladka.webp'))).toBe(true)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })

  it('verifySearchIndexRecord odrzuca tytuł wydania B w indeksie A', () => {
    const indexBody = JSON.stringify({
      version: 1,
      records: [
        {
          slug: 'publikacja-alfa',
          title: 'USZKODZONE-WYDANIE-B-8731',
          tags: [],
          text: '',
          label: 'explainer',
          minutes: 1,
        },
      ],
    })
    expect(
      verifySearchIndexRecord(
        indexBody,
        'publikacja-alfa',
        'Pierwsza publikacja wyjatekxspotlight8731',
        'USZKODZONE-WYDANIE-B-8731',
      ),
    ).toBe(false)
    expect(
      verifySearchIndexRecord(
        indexBody,
        'publikacja-alfa',
        'Pierwsza publikacja wyjatekxspotlight8731',
      ),
    ).toBe(false)
  })

  it('generateAssetManifest + verifyAssetManifest dla ilustracji repozytorium', async () => {
    const work = mkdtempSync(join(tmpdir(), 'us29-manifest-'))
    try {
      const manifest = await generateAssetManifest(process.cwd())
      expect(manifest).not.toHaveProperty('root')
      const manifestPath = join(work, 'manifest.json')
      writeAssetManifest(manifest, manifestPath)
      expect(Object.keys(manifest.files).some((p) => p.startsWith('public/images/'))).toBe(true)

      const ok = await verifyAssetManifest(manifestPath, process.cwd())
      expect(ok.ok).toBe(true)

      const miniRepo = join(work, 'mini')
      mkdirSync(join(miniRepo, 'content', 'posts', 'publikacja-alfa'), { recursive: true })
      mkdirSync(join(miniRepo, 'public', 'images'), { recursive: true })
      cpSync(join(process.cwd(), 'public/images'), join(miniRepo, 'public/images'), {
        recursive: true,
      })
      cpSync(
        join(T05, 'publikacja-alfa/okladka.webp'),
        join(miniRepo, 'content', 'posts', 'publikacja-alfa', 'okladka.webp'),
      )
      const miniManifest = await generateAssetManifest(miniRepo)
      const miniManifestPath = join(miniRepo, 'ops-manifest.json')
      writeAssetManifest(miniManifest, miniManifestPath)
      writeFileSync(
        join(miniRepo, 'content', 'posts', 'publikacja-alfa', 'okladka.webp'),
        Buffer.concat([
          readFileSync(join(miniRepo, 'content', 'posts', 'publikacja-alfa', 'okladka.webp')),
          Buffer.from([0]),
        ]),
      )
      const failed = await verifyAssetManifest(miniManifestPath, miniRepo)
      expect(failed.ok).toBe(false)
      expect(failed.mismatches[0]?.path).toBe('content/posts/publikacja-alfa/okladka.webp')
    } finally {
      rmSync(work, { recursive: true, force: true })
    }
  })

  it('buildReleaseArtifacts: dwa zestawy treści dają różne indeksy', () => {
    const root = mkdtempSync(join(tmpdir(), 'us29-rel-'))
    try {
      const postsA = join(root, 'a')
      const postsB = join(root, 'b')
      cpSync(T05, postsA, { recursive: true })
      cpSync(T05, postsB, { recursive: true })
      writeFileSync(
        join(postsB, 'publikacja-alfa/index.mdx'),
        readFileSync(join(postsB, 'publikacja-alfa/index.mdx'), 'utf8').replace(
          'wyjatekxspotlight8731',
          'zmiana-b',
        ),
      )
      const a = buildReleaseArtifacts(root, postsA, { releaseId: 'a', gitSha: 'test' })
      const b = buildReleaseArtifacts(root, postsB, { releaseId: 'b', gitSha: 'test' })
      expect(releaseFingerprintsMatch(a, b)).toBe(false)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
