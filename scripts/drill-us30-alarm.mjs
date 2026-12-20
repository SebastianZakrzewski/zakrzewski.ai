#!/usr/bin/env node
/**
 * Ćwiczenie poza produkcją — US30 / AC30-P (HTTP + webhooki na lokalnych odbiornikach).
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runUs30AlarmDrill } from './monitoring/us30-drill-core.mjs'

const result = await runUs30AlarmDrill()
const report = result.journal.toJSON()
const outPath = join(process.cwd(), 'ops', 'us30-drill-journal.json')
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
process.stdout.write(
  `${JSON.stringify({ ...report, drill: { probeBaseUrl: result.probeBaseUrl } })}\n`,
)
