import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { ContentValidationError } from '../src/features/content/content-error.ts'
import { loadContentCatalog } from '../src/features/content/catalog.ts'
import {
  experimentLinkLabel,
  experimentStatusLabel,
} from '../src/features/lab/experiment-labels.ts'

const TODAY = '2026-12-20'
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  tempDirs.length = 0
})

function tempPosts(): string {
  const dir = mkdtempSync(join(tmpdir(), 'us19-posts-'))
  tempDirs.push(dir)
  return dir
}

function experimentPublishedSource(overrides: Record<string, string> = {}): string {
  const fields = {
    status: "'published'",
    title: "'Eksperyment testowy US19'",
    lead: "'Lead eksperymentu testowego.'",
    author: "'sebastian-zakrzewski'",
    category: "'ai'",
    format: "'experiment'",
    series: "'laboratory'",
    publishedAt: "'2026-12-20'",
    cover: "{ file: 'okladka.webp', alt: 'Okładka testowa US19.' }",
    experiment: "{ stage: 'plan', question: 'Czy walidacja przechodzi?' }",
    ...overrides,
  }
  const body = Object.entries(fields)
    .map(([key, value]) => `  ${key}: ${value},`)
    .join('\n')
  return `export const post = {\n${body}\n}\n\n## Treść\n\nTreść planu US19.\n`
}

function writePost(postsDir: string, slug: string, source: string): void {
  const postDir = join(postsDir, slug)
  mkdirSync(postDir, { recursive: true })
  writeFileSync(join(postDir, 'index.mdx'), source)
  writeFileSync(join(postDir, 'okladka.webp'), 'cover')
}

function expectValidationError(run: () => unknown): ContentValidationError {
  try {
    run()
    throw new Error('oczekiwano błędu walidacji')
  } catch (error) {
    expect(error).toBeInstanceOf(ContentValidationError)
    return error as ContentValidationError
  }
}

describe('US19 · Plan badania', () => {
  it('AC19-N: brak pytania zatrzymuje publikację i wskazuje pole experiment.question', () => {
    const postsDir = tempPosts()
    writePost(
      postsDir,
      'brak-pytania',
      experimentPublishedSource({ experiment: "{ stage: 'plan' }" }),
    )
    const error = expectValidationError(() =>
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir }),
    )
    expect(error.message).toContain('brak-pytania/index.mdx')
    expect(error.message).toContain('pole experiment.question')
    expect(error.message).toContain('pytania badawczego')
    expect(error.issues.some((issue) => issue.field === 'experiment.question')).toBe(true)
  })

  it('AC19-N: brak etapu zatrzymuje publikację i wskazuje pole experiment.stage', () => {
    const postsDir = tempPosts()
    writePost(
      postsDir,
      'brak-etapu',
      experimentPublishedSource({
        experiment: "{ question: 'Pytanie bez etapu US19?' }",
      }),
    )
    const error = expectValidationError(() =>
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir }),
    )
    expect(error.message).toContain('brak-etapu/index.mdx')
    expect(error.message).toContain('pole experiment.stage')
    expect(error.message).toContain('etapu plan lub results')
    expect(error.issues.some((issue) => issue.field === 'experiment.stage')).toBe(true)
  })

  it('etykiety planu eksperymentu są spójne z widokiem serii', () => {
    expect(experimentStatusLabel('plan')).toBe('Plan eksperymentu')
    expect(experimentLinkLabel('plan')).toBe('Zobacz plan')
  })
})
