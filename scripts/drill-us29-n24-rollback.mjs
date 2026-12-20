import { join } from 'node:path'
import {
  runUs29N24RollbackDrill,
  writeN24DrillReport,
} from './recovery/n24-rollback-drill-core.mjs'
import { sanitizeDrillReport } from './recovery/sanitize-drill-report.mjs'

const includeHttp = process.argv.includes('--http')
const report = await runUs29N24RollbackDrill({ includeHttpProbe: includeHttp })
const sanitized = sanitizeDrillReport(report)

const outPath = join(process.cwd(), 'ops', 'us29-n24-drill-report.json')
writeN24DrillReport(outPath, sanitized)

console.log(JSON.stringify(sanitized, null, 2))
if (!report.ok) {
  console.error('Ćwiczenie N24 niezaliczone.')
  process.exit(1)
}
console.log('Ćwiczenie N24 zaliczone.')
