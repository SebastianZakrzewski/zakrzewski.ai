import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { N11_WORKING_BUDGETS_KIB } from '../../src/features/perf/n11-budgets.ts'

const root = process.cwd()
const coldPath =
  process.env.US25_PERF_RESULTS_JSON ?? join(root, 'docs/evidence/us25-cold-loads.json')
const scalePath =
  process.env.US25_SCALE_RESULTS_JSON ?? join(root, 'docs/evidence/us25-scale-benchmark.json')
const baselinePath = join(root, 'docs/evidence/us25-performance-baseline.json')
const reportPath = join(root, 'docs/evidence/us25-performance-report.md')

const updateBaseline =
  process.argv.includes('--update-baseline') || process.env.US25_UPDATE_BASELINE === '1'

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return fallback
  }
}

function median(values) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid]
  return (sorted[mid - 1] + sorted[mid]) / 2
}

const cold = readJson(coldPath, null)
const scale = readJson(scalePath, { rows: [] })
const baseline = readJson(baselinePath, null)

function compareMedian(current, baseRow) {
  if (!baseline || !baseRow) {
    return {
      status: 'pierwsza-baza-pomiarowa',
      deltaLcpMs: null,
      deltaCls: null,
      deltaTransferKiB: null,
    }
  }
  return {
    status: 'porównanie-z-zatwierdzoną-bazą',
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
    baseline?.coldSummary?.find((item) => item.profile === row.profile && item.route === row.route),
  ),
}))

const samples = cold?.samples ?? []
const retriedSamples = samples.filter((row) => row.retried)
const violationSamples = samples.filter((row) => row.budgetViolations?.length > 0)

function aggregateBreakdownKiB(profile, route) {
  const rows = samples.filter((s) => s.profile === profile && s.route === route)
  const keys = ['javascript', 'css', 'fonts', 'heroImage', 'document', 'other']
  const out = {}
  for (const key of keys) {
    const values = rows.map((r) => r.breakdownKiB?.[key] ?? 0)
    out[key] = values.length ? median(values) : 0
  }
  out.total = keys.reduce((sum, key) => sum + (out[key] ?? 0), 0)
  return out
}

const lines = []
lines.push('# US25 · Raport wydajności i skali')
lines.push('')
lines.push(`Wygenerowano: ${new Date().toISOString()}`)
lines.push('')
if (cold?.measurementProfiles?.length) {
  lines.push('### Profil pomiarowy N09 (CPU + sieć)')
  lines.push('')
  for (const profile of cold.measurementProfiles) {
    lines.push(
      `- **${profile.device}** · ${profile.viewport.width}×${profile.viewport.height} px · CPU ×${profile.cpuThrottleRate} · ${profile.network.label}`,
    )
  }
  lines.push('')
}

lines.push('## AC25-P · 24 zimne wejścia (N09)')
lines.push('')
lines.push(
  '| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |',
)
lines.push('|---|---|---:|---:|---:|---|')
for (const row of comparisons) {
  const delta = row.comparison
  const note =
    delta.status === 'pierwsza-baza-pomiarowa'
      ? 'Pierwsza baza pomiarowa (brak zatwierdzonej bazy lub pierwszy zapis)'
      : `ΔLCP ${delta.deltaLcpMs ?? '—'} ms, ΔCLS ${delta.deltaCls ?? '—'}, Δtransfer ${delta.deltaTransferKiB ?? '—'} KiB`
  lines.push(
    `| ${row.profile} | ${row.route} | ${row.medianLcpMs ?? '—'} | ${row.medianCls?.toFixed(4) ?? '—'} | ${row.medianTransferKiB?.toFixed(2) ?? '—'} | ${note} |`,
  )
}
lines.push('')
lines.push('### Surowe próby (24 zimne wejścia)')
lines.push('')
lines.push(
  '| # | Profil | Trasa | Próba | LCP (ms) | CLS | Transfer (KiB) | N10 | N11 naruszenia | Powtórka |',
)
lines.push('|---:|---|---|---:|---:|---:|---:|:---:|---|:---:|')
samples.forEach((row, index) => {
  const violations = row.budgetViolations?.map((v) => v.bucket).join(', ') || '—'
  lines.push(
    `| ${index + 1} | ${row.profile} | ${row.route} | ${row.run} | ${row.lcpMs ?? '—'} | ${row.cls?.toFixed(4) ?? '—'} | ${row.transferKiB?.toFixed(2) ?? '—'} | ${row.n10Ok ? 'OK' : 'FAIL'} | ${violations} | ${row.retried ? 'tak' : 'nie'} |`,
  )
})
lines.push('')
lines.push('Pełny JSON: `docs/evidence/us25-cold-loads.json`.')
lines.push('')

if (cold?.spotlightUiTimeToResultsMs != null) {
  lines.push(
    `- **Spotlight UI (katalog perf):** ${cold.spotlightUiTimeToResultsMs} ms od otwarcia do pierwszego widocznego wyniku (desktop, token t05).`,
  )
  lines.push('')
}

lines.push('## AC25-N · N10 i N11')
lines.push('')
lines.push(
  '- **N10:** przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + Vitest `tests/us25-perf-negative.test.ts`).',
)
lines.push(
  `- **N11 powtórki:** prób z powtórką budżetu: **${retriedSamples.length}**; prób z naruszeniem po pomiarze (w tym po powtórce): **${violationSamples.length}**. Powtórka wykonuje drugie zimne wejście w tych samych warunkach CPU/sieci.`,
)
lines.push('')
lines.push('### Budżet transferu wejścia (N11 — robocze limity, KiB)')
lines.push('')
lines.push('| Koszyk | Limit roboczy | mobile `/` mediana | desktop `/` mediana |')
lines.push('|---|---:|---:|---:|')
const mobileHome = aggregateBreakdownKiB('mobile', '/')
const desktopHome = aggregateBreakdownKiB('desktop', '/')
lines.push(
  `| JavaScript | ${N11_WORKING_BUDGETS_KIB.javascript} | ${mobileHome.javascript?.toFixed(2)} | ${desktopHome.javascript?.toFixed(2)} |`,
)
lines.push(
  `| CSS | ${N11_WORKING_BUDGETS_KIB.css} | ${mobileHome.css?.toFixed(2)} | ${desktopHome.css?.toFixed(2)} |`,
)
lines.push(
  `| Fonty | ${N11_WORKING_BUDGETS_KIB.fonts} | ${mobileHome.fonts?.toFixed(2)} | ${desktopHome.fonts?.toFixed(2)} |`,
)
lines.push(
  `| Obrazy (hero/wpisy) | ${N11_WORKING_BUDGETS_KIB.heroImageMobile} / ${N11_WORKING_BUDGETS_KIB.heroImageDesktop} | ${mobileHome.heroImage?.toFixed(2)} | ${desktopHome.heroImage?.toFixed(2)} |`,
)
lines.push(
  `| **Suma zasobów** | — | ${mobileHome.total?.toFixed(2)} | ${desktopHome.total?.toFixed(2)} |`,
)
lines.push('')
lines.push('### Kalibracja indeksu Spotlight (N11)')
lines.push('')
const row500 = (scale.rows ?? []).find((row) => row.publicPostCount === 500)
if (row500) {
  lines.push(
    `- Katalog **500** wpisów: rozmiar indeksu **${row500.searchIndexSizeKiB} KiB** (roboczy limit pierwszego otwarcia: **${N11_WORKING_BUDGETS_KIB.spotlightIndexFirstOpen} KiB**) — wymaga kalibracji / akceptacji właściciela przed egzekwowaniem; nie blokuje wydania MVP.`,
  )
} else {
  lines.push('- Brak wiersza 500 w benchmarku skali.')
}
lines.push('')
lines.push('## AC25-B · Skala katalogu (N12)')
lines.push('')
lines.push(
  '| Wpisy | Slugi zgodne (katalog = indeks = mapa XML) | Budowa katalogu (ms) | Mapa XML `/artykuly/` | Indeks (KiB) | Czas do wyników (ms) | Trafienia |',
)
lines.push('|---:|---|---:|---:|---:|---:|---:|')
for (const row of scale.rows ?? []) {
  lines.push(
    `| ${row.publicPostCount} | ${row.slugsConsistent ? 'tak' : 'NIE'} (${row.uniquePublicSlugs}) | ${row.contentBuildMs} | ${row.sitemapArticleSlugCount} | ${row.searchIndexSizeKiB} | ${row.spotlightTimeToResultsMs ?? row.searchQueryLatencyMs} (fetch ${row.spotlightFetchMs ?? '—'} + parse ${row.spotlightParseMs ?? '—'} + zapytanie ${row.spotlightQueryToHitsMs ?? '—'}) | ${row.searchHitCount} |`,
  )
}
lines.push('')
lines.push(
  'Czas do wyników: HTTP pobranie indeksu, parse JSON i `searchIndexRecords` (izolowany serwer w `benchmark-catalog-scale.mjs`).',
)
lines.push('')
lines.push('Źródło JSON: `docs/evidence/us25-scale-benchmark.json`.')
lines.push('')

writeFileSync(reportPath, `${lines.join('\n')}\n`, 'utf8')

if (!existsSync(baselinePath) || updateBaseline) {
  const nextBaseline = {
    calibratedAt: new Date().toISOString(),
    note: updateBaseline
      ? 'Zaktualizowano flagą --update-baseline / US25_UPDATE_BASELINE=1'
      : 'Pierwsza zapisana baza pomiarowa',
    coldSummary: (cold?.summary ?? []).map((row) => ({
      profile: row.profile,
      route: row.route,
      medianLcpMs: row.medianLcpMs,
      medianCls: row.medianCls,
      medianTransferKiB: row.medianTransferKiB,
    })),
    scaleRows: scale.rows ?? [],
    measurementProfiles: cold?.measurementProfiles ?? [],
  }
  writeFileSync(baselinePath, `${JSON.stringify(nextBaseline, null, 2)}\n`, 'utf8')
  console.log(`Baza zapisana: ${baselinePath}`)
} else {
  console.log(`Baza bez zmian (istnieje ${baselinePath}; użyj --update-baseline aby nadpisać).`)
}
console.log(`Raport: ${reportPath}`)
