import { execSync } from 'node:child_process'

try {
  const diff = execSync('git diff --name-only -- src/features/content/generated/', {
    encoding: 'utf8',
  }).trim()
  if (diff.length > 0) {
    console.error('Po test:perf pozostały zmiany w src/features/content/generated/:')
    console.error(diff)
    process.exit(1)
  }
  console.log('OK: src/features/content/generated/ bez zmian względem HEAD.')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
