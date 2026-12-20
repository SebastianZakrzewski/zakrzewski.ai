import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildContentArtifacts,
  listGeneratedPublicAssetFiles,
} from '../src/features/content/build-catalog.ts'
import { DRAFT_MARKER } from '../src/features/content/synthetic-markers.ts'

const TODAY = '2026-12-20'
const FIXTURES = join(process.cwd(), 'tests/fixtures/t05-posts')
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  tempDirs.length = 0
})

function trackDir(dir: string): string {
  tempDirs.push(dir)
  return dir
}

function copyDirPosts(target: string): void {
  mkdirSync(target, { recursive: true })
  for (const name of readdirSync(FIXTURES)) {
    cpSync(join(FIXTURES, name), join(target, name), { recursive: true })
  }
}

function publishedSource(slug: string): string {
  return `export const post = {
  status: 'published',
  title: 'Wpis ${slug}',
  lead: 'Lead ${slug}',
  author: 'sebastian-zakrzewski',
  category: 'ai',
  format: 'explainer',
  publishedAt: '2026-12-17',
  cover: { file: 'okladka-wycofana.webp', alt: 'Okładka do wycofania.' },
}

## Treść

Publiczny tekst ${slug}.
`
}

describe('US02 izolacja szkicu · T05', () => {
  it('AC02-P: katalog publiczny ma trzy wpisy i osobny szkic poza publikacją', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us02-work-')))
    const postsDir = join(work, 'posts')
    copyDirPosts(postsDir)
    const result = buildContentArtifacts({
      cwd: work,
      postsDir,
      generatedDir: join(work, 'generated'),
      publicAssetsDir: join(work, 'public/posts'),
      publicSearchDir: join(work, 'public/search'),
      today: TODAY,
    })
    expect(result.publicPosts).toHaveLength(3)
    expect(result.draftPosts.map((post) => post.slug)).toEqual(['testowy-szkic'])
    const indexText = readFileSync(
      join(work, 'public/search', `index.${result.searchIndexHash}.json`),
      'utf8',
    )
    expect(indexText).not.toContain(DRAFT_MARKER)
    expect(indexText).not.toContain('testowy-szkic')
    expect(indexText).not.toContain('szkic-wylacznie')
  })

  it('AC02-B: wycofanie publikacji usuje wpis i ilustrację z artefaktów w tym samym katalogu', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us02-unpublish-')))
    const postsDir = join(work, 'posts')
    const generatedDir = join(work, 'generated')
    const publicAssetsDir = join(work, 'public/posts')
    const publicSearchDir = join(work, 'public/search')

    copyDirPosts(postsDir)
    const slug = 'wpis-do-wycofania'
    const postDir = join(postsDir, slug)
    mkdirSync(postDir, { recursive: true })
    writeFileSync(join(postDir, 'index.mdx'), publishedSource(slug))
    writeFileSync(join(postDir, 'okladka-wycofana.webp'), 'unpublish-me')

    buildContentArtifacts({
      cwd: work,
      postsDir,
      generatedDir,
      publicAssetsDir,
      publicSearchDir,
      today: TODAY,
    })
    expect(listGeneratedPublicAssetFiles(publicAssetsDir).some((path) => path.includes(slug))).toBe(
      true,
    )

    writeFileSync(
      join(postDir, 'index.mdx'),
      `export const post = {\n  title: 'Wpis po wycofaniu',\n}\n\n## Treść\n\nSzkic po wycofaniu.\n`,
    )

    const second = buildContentArtifacts({
      cwd: work,
      postsDir,
      generatedDir,
      publicAssetsDir,
      publicSearchDir,
      today: TODAY,
    })
    expect(second.publicPosts.some((post) => post.slug === slug)).toBe(false)
    expect(second.draftPosts.some((post) => post.slug === slug)).toBe(true)
    expect(listGeneratedPublicAssetFiles(publicAssetsDir).some((path) => path.includes(slug))).toBe(
      false,
    )
    const indexText = readFileSync(
      join(publicSearchDir, `index.${second.searchIndexHash}.json`),
      'utf8',
    )
    expect(indexText).not.toContain(slug)
  })
})
