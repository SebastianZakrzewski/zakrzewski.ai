import { join } from 'node:path'
import { writeJsonReport } from './recovery/release-snapshot.mjs'
import { runUs29N25RestoreDrill } from './recovery/n25-restore-drill-core.mjs'
import { sanitizeDrillReport } from './recovery/sanitize-drill-report.mjs'

const ALLOWED_MODES = ['restore', 'corrupt', 'missing', 'rpo-breach']
const mode = process.argv.find((arg) => arg.startsWith('--mode='))?.split('=')[1] ?? 'restore'

if (!ALLOWED_MODES.includes(mode)) {
  console.error(
    `Nieznany tryb --mode=${mode}. Dozwolone: ${ALLOWED_MODES.map((m) => `--mode=${m}`).join(', ')}`,
  )
  process.exit(1)
}

const includeHttp = !process.argv.includes('--no-http')

/** @type {Parameters<typeof runUs29N25RestoreDrill>[0]} */
const options = { includeHttpProbe: includeHttp }
if (mode === 'corrupt') {
  options.corruptIllustration = true
  options.includeHttpProbe = false
} else if (mode === 'missing') {
  options.missingIllustration = true
  options.includeHttpProbe = false
} else if (mode === 'rpo-breach') {
  options.backupAgeMs = 26 * 60 * 60 * 1000
  options.skipBuild = true
  options.includeHttpProbe = false
}

const report = await runUs29N25RestoreDrill(options)
const sanitized = sanitizeDrillReport(report)
const reportSuffix =
  mode === 'corrupt'
    ? '-corrupt'
    : mode === 'missing'
      ? '-missing'
      : mode === 'rpo-breach'
        ? '-rpo-breach'
        : ''
const outPath = join(process.cwd(), `ops/us29-n25-drill-report${reportSuffix}.json`)
writeJsonReport(outPath, sanitized)

console.log(JSON.stringify(sanitized, null, 2))

if (!report.ok) {
  if (mode === 'corrupt' || mode === 'missing') {
    console.error(`Ćwiczenie AC29-N (${mode}): nie wykryto oczekiwanej niezgodności wykazu.`)
  } else {
    console.error('Ćwiczenie N25 niezaliczone.')
  }
  process.exit(1)
}

if (mode === 'corrupt' || mode === 'missing') {
  console.log(`Ćwiczenie AC29-N (${mode}): wykryto uszkodzenie ilustracji (oczekiwane).`)
  process.exit(0)
}

console.log('Ćwiczenie N25 zaliczone.')
process.exit(0)
