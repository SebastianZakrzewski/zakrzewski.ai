import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const coldPath =
  process.env.US25_PERF_RESULTS_JSON ?? join(root, 'docs/evidence/us25-cold-loads.json')
const scalePath =
  process.env.US25_SCALE_RESULTS_JSON ?? join(root, 'docs/evidence/us25-scale-benchmark.json')
const baselinePath = join(root, 'docs/evidence/us25-performance-baseline.json')
const reportPath = join(root, 'docs/evidence/us25-performance-report.md')

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return fallback
  }
}

const cold = readJson(coldPath, null)
const scale = readJson(scalePath, { rows: [] })
const baseline = readJson(baselinePath, { coldSummary: [], scaleRows: [] })

function compareMedian(current, baseRow) {
  if (!baseRow)
    return {
      status: 'pierwsza-kalibracja',
      deltaLcpMs: null,
      deltaCls: null,
      deltaTransferKiB: null,
    }
  return {
    status: 'porównanie-z-bazą',
    deltaLcpMs:
      current.medianLcpMs !== null && baseRow.medianLcpMs !== null
        ? Number((current.medianLcpMs - baseRow.medianLcpMs).toFixed(1))
        : null,
    deltaCls:
      current.medianCls !== null && baseRow.medianCls !== null
        ? Number((current.medianCls - baseRow.medianCls).toFixed(4))
        : null,
    deltaTransferKiB:
      current.medianTransferKiB !== null && baseRow.medianTransferKiB !== null
        ? Number((current.medianTransferKiB - baseRow.medianTransferKiB).toFixed(2))
        : null,
  }
}

const comparisons = (cold?.summary ?? []).map((row) => ({
  ...row,
  comparison: compareMedian(
    row,
    baseline.coldSummary?.find((item) => item.profile === row.profile && item.route === row.route),
  ),
}))

const lines = []
lines.push('# US25 · Raport wydajności i skali')
lines.push('')
lines.push(`Wygenerowano: ${new Date().toISOString()}`)
lines.push('')
lines.push('## AC25-P · 24 zimne wejścia (N09)')
lines.push('')
lines.push(
  '| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |',
)
lines.push('|---|---|---:|---:|---:|---|')
for (const row of comparisons) {
  const delta = row.comparison
  const note =
    delta.status === 'pierwsza-kalibracja'
      ? 'pierwsza kalibracja'
      : `ΔLCP ${delta.deltaLcpMs ?? '—'} ms, ΔCLS ${delta.deltaCls ?? '—'}, Δtransfer ${delta.deltaTransferKiB ?? '—'} KiB`
  lines.push(
    `| ${row.profile} | ${row.route} | ${row.medianLcpMs ?? '—'} | ${row.medianCls?.toFixed(4) ?? '—'} | ${row.medianTransferKiB?.toFixed(2) ?? '—'} | ${note} |`,
  )
}
lines.push('')
lines.push('Surowe próbki: `docs/evidence/us25-cold-loads.json`.')
lines.push('')
lines.push('## AC25-N · N10 i N11')
lines.push('')
lines.push(
  '- N10: przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + testy Vitest `tests/us25-perf-negative.test.ts`).',
)
lines.push(
  '- N11: przekroczenie roboczego budżetu transferu powtarzane w tej samej sesji; przy drugim przekroczeniu wpis trafia do raportu kalibracji (nie blokuje wydania do akceptacji progów).',
)
lines.push('')
lines.push('## AC25-B · Skala katalogu (N12)')
lines.push('')
lines.push(
  '| Wpisy publiczne | Slugi (katalog = indeks = mapa) | Czas budowy katalogu (ms) | Indeks (KiB) | Zapytanie (ms) | Trafienia |',
)
lines.push('|---:|---|---:|---:|---:|---:|')
for (const row of scale.rows ?? []) {
  lines.push(
    `| ${row.publicPostCount} | ${row.slugsConsistent ? 'zgodne' : 'ROZBIEŻNOŚĆ'} (${row.uniquePublicSlugs}) | ${row.contentBuildMs} | ${row.searchIndexSizeKiB} | ${row.searchQueryLatencyMs} | ${row.searchHitCount} |`,
  )
}
lines.push('')
lines.push(
  'Źródło: `docs/evidence/us25-scale-benchmark.json` (katalogi syntetyczne wyłącznie w katalogu tymczasowym).',
)
lines.push('')

writeFileSync(reportPath, `${lines.join('\n')}\n`, 'utf8')

const nextBaseline = {
  calibratedAt: new Date().toISOString(),
  coldSummary: (cold?.summary ?? []).map((row) => ({
    profile: row.profile,
    route: row.route,
    medianLcpMs: row.medianLcpMs,
    medianCls: row.medianCls,
    medianTransferKiB: row.medianTransferKiB,
  })),
  scaleRows: scale.rows ?? [],
}
writeFileSync(baselinePath, `${JSON.stringify(nextBaseline, null, 2)}\n`, 'utf8')
console.log(`Raport: ${reportPath}`)
console.log(`Baza: ${baselinePath}`)
