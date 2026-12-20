/**
 * AC28-N / N22: automatyczna próba negatywna w CI — wadliwe metadane MDX
 * muszą zatrzymać walidację z plikiem i powodem (kod wyjścia ≠ 0).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const TODAY = process.env.CONTENT_TODAY ?? '2026-12-20'
const SLUG = 'ac28-wadliwe-metadane'
const postsDir = mkdtempSync(join(tmpdir(), 'ac28-posts-'))

try {
  const postDir = join(postsDir, SLUG)
  mkdirSync(postDir, { recursive: true })
  writeFileSync(
    join(postDir, 'index.mdx'),
    `export const post = {
  status: "published",
  title: "Wpis testowy AC28",
  lead: "Lead",
  author: "sebastian-zakrzewski",
  category: "ai",
  format: "explainer",
  publishedAt: "2026-12-20",
  cover: { file: "brak.webp", alt: "Brak pliku okładki." },
}

## Treść

Tekst testowy AC28-N.
`,
  )

  const result = spawnSync(process.execPath, ['scripts/check-content.mjs'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, CONTENT_POSTS_DIR: postsDir, CONTENT_TODAY: TODAY },
  })

  if (result.status === 0) {
    console.error('AC28-N: oczekiwano błędu walidacji, otrzymano sukces')
    if (result.stdout) process.stdout.write(result.stdout)
    process.exit(1)
  }

  const output = `${result.stderr}\n${result.stdout}`
  if (!output.includes(`${SLUG}/index.mdx`)) {
    console.error(`AC28-N: brak ścieżki pliku (${SLUG}/index.mdx) w raporcie CI`)
    process.stderr.write(result.stderr)
    process.stdout.write(result.stdout)
    process.exit(1)
  }
  if (!/pole cover\.file|okładki/i.test(output)) {
    console.error('AC28-N: brak czytelnego powodu (pole okładki) w raporcie CI')
    process.stderr.write(result.stderr)
    process.stdout.write(result.stdout)
    process.exit(1)
  }

  console.log('AC28-N: walidacja wadliwego MDX zatrzymana z plikiem i powodem')
} finally {
  rmSync(postsDir, { recursive: true, force: true })
}
