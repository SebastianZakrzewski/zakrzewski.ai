import { join } from 'node:path'
import { writeJsonReport } from './recovery/release-snapshot.mjs'
import { runUs29N25RestoreDrill } from './recovery/n25-restore-drill-core.mjs'
import { sanitizeDrillReport } from './recovery/sanitize-drill-report.mjs'

const mode = process.argv.find((arg) => arg.startsWith('--mode='))?.split('=')[1] ?? 'restore'
const includeHttp = !process.argv.includes('--no-http')

/** @type {Parameters<typeof runUs29N25RestoreDrill>[0]} */
const options = { includeHttpProbe: includeHttp }
if (mode === 'corrupt') {
  options.corruptIllustration = true
  options.includeHttpProbe = false
} else if (mode === 'rpo-breach') {
  options.backupAgeMs = 26 * 60 * 60 * 1000
}

const report = await runUs29N25RestoreDrill(options)
const sanitized = sanitizeDrillReport(report)
const outPath = join(
  process.cwd(),
  `ops/us29-n25-drill-report${mode === 'corrupt' ? '-corrupt' : ''}.json`,
)
writeJsonReport(outPath, sanitized)

console.log(JSON.stringify(sanitized, null, 2))
if (!report.ok && mode === 'restore') {
  console.error('Ćwiczenie N25 niezaliczone.')
  process.exit(1)
}
if (mode === 'corrupt') {
  if (report.ok) {
    console.log('Ćwiczenie AC29-N: wykryto uszkodzoną ilustrację (oczekiwane).')
    process.exit(0)
  }
  console.error('Ćwiczenie AC29-N: nie wykryto uszkodzenia ilustracji.')
  process.exit(1)
}
console.log('Ćwiczenie N25 zaliczone.')
