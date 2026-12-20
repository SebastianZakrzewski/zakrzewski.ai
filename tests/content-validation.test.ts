import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it } from 'vitest'
import { ContentValidationError } from '../src/features/content/content-error.ts'
import {
  assertUniqueSlugs,
  listPublicPosts,
  loadContentCatalog,
} from '../src/features/content/catalog.ts'

const TODAY = '2026-12-20'
const SECRET = 'TAJNY-SZKIC-ZNACZNIK-US01'
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) {
    rmSync(dir, { recursive: true, force: true })
  }
  tempDirs.length = 0
})

function trackTempDir(dir: string): string {
  tempDirs.push(dir)
  return dir
}

function publishedSource(overrides: Record<string, string> = {}): string {
  const fields = {
    status: '"published"',
    title: '"Poprawny wpis"',
    lead: '"Lead testowy"',
    author: '"sebastian-zakrzewski"',
    category: '"ai"',
    format: '"explainer"',
    publishedAt: '"2026-12-20"',
    cover: '{ file: "okladka.webp", alt: "Lokalna okładka testowa." }',
    ...overrides,
  }
  const body = Object.entries(fields)
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `  ${key}: ${value},`)
    .join('\n')
  return `export const post = {\n${body}\n}\n\n## Treść\n\n${SECRET}\nthrow new Error(${JSON.stringify(SECRET)})\n`
}

function writePost(
  postsDir: string,
  slug: string,
  source: string,
  cover: boolean | string = true,
): string {
  const postDir = join(postsDir, slug)
  mkdirSync(postDir, { recursive: true })
  writeFileSync(join(postDir, 'index.mdx'), source)
  if (cover)
    writeFileSync(join(postDir, typeof cover === 'string' ? cover : 'okladka.webp'), 'cover')
  return join(postDir, 'index.mdx')
}

function tempPosts(): string {
  return trackTempDir(mkdtempSync(join(tmpdir(), 'us01-posts-')))
}

function withImportPreamble(preamble: string): string {
  return `${preamble}\n${publishedSource()}`
}

function withModuleSnippetBeforeMarkdown(snippet: string): string {
  return publishedSource().replace('\n\n## Treść', `\n${snippet}\n\n## Treść`)
}

function withModuleSnippetAfterHeading(snippet: string): string {
  return publishedSource().replace(`## Treść\n\n${SECRET}`, `## Treść\n\n${snippet}\n\n${SECRET}`)
}

function withFencedImportAfterHeading(): string {
  return withModuleSnippetAfterHeading('```ts\nimport fs from "node:fs"\n```')
}

function issueText(error: unknown): string {
  expect(error).toBeInstanceOf(ContentValidationError)
  return (error as ContentValidationError).message
}

describe('US01 walidacja wpisu', () => {
  it('AC01-P: poprawny wpis przechodzi i trafia do katalogu publicznego', () => {
    const postsDir = tempPosts()
    writePost(postsDir, 'poprawny-wpis', publishedSource())
    const catalog = loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
    expect(catalog.publicPosts.map((post) => post.slug)).toEqual(['poprawny-wpis'])
    expect(listPublicPosts({ postsDir, today: TODAY, cwd: postsDir })).toHaveLength(1)
  })

  it('brak statusu oznacza szkic i nie trafia do katalogu publicznego', () => {
    const postsDir = tempPosts()
    writePost(
      postsDir,
      'szkic-bez-statusu',
      `export const post = {\n  title: "Szkic",\n}\n\n${SECRET}\n`,
      false,
    )
    const catalog = loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
    expect(catalog.posts[0]?.status).toBe('draft')
    expect(catalog.publicPosts).toEqual([])
  })

  it('AC01-N: nieznany status zatrzymuje walidację bez ujawnienia treści', () => {
    const postsDir = tempPosts()
    writePost(postsDir, 'nieznany-status', publishedSource({ status: '"archived"' }))
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('nieznany-status/index.mdx')
      expect(text).toContain('pole status')
      expect(text).toContain('nieznany status')
      expect(text).not.toContain(SECRET)
      expect(text).not.toContain('Poprawny wpis')
    }
  })

  it('AC01-N: obcy import zatrzymuje walidację bez ujawnienia treści', () => {
    const postsDir = tempPosts()
    writePost(postsDir, 'obcy-import', `import fs from "node:fs"\n${publishedSource()}`)
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('obcy-import/index.mdx')
      expect(text).toContain('pole import')
      expect(text).toContain('lokalne importy')
      expect(text).not.toContain(SECRET)
    }
  })

  it('AC01-N: powtórzony slug zatrzymuje walidację bez ujawnienia treści', () => {
    const issues = assertUniqueSlugs([
      { slug: 'powtorzony', file: 'kopia-a/index.mdx' },
      { slug: 'powtorzony', file: 'kopia-b/index.mdx' },
    ])
    const text = issues
      .map((issue) => `${issue.file}: pole ${issue.field}; reguła: ${issue.rule}`)
      .join('\n')
    expect(text).toContain('kopia-a/index.mdx')
    expect(text).toContain('kopia-b/index.mdx')
    expect(text).toContain('pole slug')
    expect(text).toContain('slug musi być unikalny')
    expect(text).not.toContain(SECRET)
  })

  it('AC01-N: brak okładki zatrzymuje walidację bez ujawnienia treści', () => {
    const postsDir = tempPosts()
    writePost(postsDir, 'brak-okladki', publishedSource(), false)
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('brak-okladki/index.mdx')
      expect(text).toContain('pole cover.file')
      expect(text).toContain('okładki')
      expect(text).not.toContain(SECRET)
    }
  })

  it('AC01-B: równe daty przechodzą, wcześniejsza aktualizacja powoduje błąd', () => {
    const equalDir = tempPosts()
    writePost(equalDir, 'rowne-daty', publishedSource({ updatedAt: '"2026-12-20"' }))
    expect(
      loadContentCatalog({ postsDir: equalDir, today: TODAY, cwd: equalDir }).publicPosts,
    ).toHaveLength(1)

    const earlierDir = tempPosts()
    writePost(
      earlierDir,
      'wczesniejsza-aktualizacja',
      publishedSource({ updatedAt: '"2026-12-19"' }),
    )
    try {
      loadContentCatalog({ postsDir: earlierDir, today: TODAY, cwd: earlierDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('wczesniejsza-aktualizacja/index.mdx')
      expect(text).toContain('pole updatedAt')
      expect(text).toContain('nie może być wcześniejsza')
      expect(text).not.toContain(SECRET)
    }
  })

  it('odrzuca __proto__ w metadanych i nie publikuje wpisu przez dziedziczenie statusu', () => {
    const postsDir = tempPosts()
    writePost(
      postsDir,
      'proto-pollution',
      `export const post = {
  "__proto__": { status: "published" },
  title: "Bez własnego statusu",
}

## Treść

${SECRET}
`,
      false,
    )
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('proto-pollution/index.mdx')
      expect(text).toContain('__proto__, prototype ani constructor')
      expect(text).not.toContain(SECRET)
    }
  })

  it('odrzuca wyliczane metadane i nie wykonuje MDX', () => {
    const postsDir = tempPosts()
    writePost(
      postsDir,
      'wyliczane-meta',
      `export const post = {\n  status: "published",\n  title: "A" + "B",\n}\n\n${SECRET}\n`,
    )
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('pole post')
      expect(text).toContain('literały danych')
      expect(text).not.toContain(SECRET)
    }
  })
})

describe('US01 skan importów MDX (regresja bezpieczeństwa)', () => {
  it.each([
    ['import wieloliniowy', 'import {\n  readFileSync\n} from "node:fs"'],
    ['komentarz na końcu importu', 'import fs from "node:fs" // foreign'],
    ['brak spacji po from', 'import fs from"node:fs"'],
    ['nowa linia po import', 'import\nfs from "node:fs"'],
    ['export from zewnętrznego modułu', 'export { readFileSync } from "node:fs"'],
  ])('%s', (_label, preamble) => {
    const postsDir = tempPosts()
    writePost(postsDir, 'obcy-import-ast', withImportPreamble(preamble))
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('obcy-import-ast/index.mdx')
      expect(text).toContain('pole import')
      expect(text).not.toContain(SECRET)
    }
  })

  it.each([
    ['import po nagłówku', 'import fs from "node:fs"'],
    ['import wieloliniowy po nagłówku', 'import {\n  readFileSync\n} from "node:fs"'],
    ['dynamiczny import() po nagłówku', 'void import("node:fs")'],
    ['require() po nagłówku', 'const fs = require("node:fs")'],
  ])('odrzuca %s', (_label, snippet) => {
    const postsDir = tempPosts()
    writePost(postsDir, 'obcy-import-po-naglowku', withModuleSnippetAfterHeading(snippet))
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('obcy-import-po-naglowku/index.mdx')
      expect(text).toContain('pole import')
      expect(text).not.toContain(SECRET)
    }
  })

  it('dopuszcza import w ogrodzonym bloku kodu po nagłówku', () => {
    const postsDir = tempPosts()
    writePost(postsDir, 'przyklad-w-fence', withFencedImportAfterHeading())
    const posts = loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir }).publicPosts
    expect(posts.some((post) => post.slug === 'przyklad-w-fence')).toBe(true)
  })

  it.each([
    ['dynamiczny import()', 'void import("node:fs")'],
    ['require()', 'const fs = require("node:fs")'],
  ])('odrzuca %s przed nagłówkiem', (_label, snippet) => {
    const postsDir = tempPosts()
    writePost(postsDir, 'zakazany-import', withModuleSnippetBeforeMarkdown(snippet))
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('zakazany-import/index.mdx')
      expect(text).toContain('pole import')
      expect(text).not.toContain(SECRET)
    }
  })
})

describe('US01 catalog hardening', () => {
  it('odrzuca katalog wpisu wskazujący poza content/posts przez symlink', () => {
    const postsDir = tempPosts()
    const outsideDir = trackTempDir(mkdtempSync(join(tmpdir(), 'us01-outside-')))
    writePost(outsideDir, 'ukryty', publishedSource())
    symlinkSync(join(outsideDir, 'ukryty'), join(postsDir, 'ukryty'))
    try {
      loadContentCatalog({ postsDir, today: TODAY, cwd: postsDir })
      throw new Error('oczekiwano błędu')
    } catch (error) {
      const text = issueText(error)
      expect(text).toContain('ukryty')
      expect(text).toContain('content/posts')
      expect(text).not.toContain(SECRET)
    }
  })
})

describe('US01 check-content', () => {
  it('buduje każdą negatywną kopię osobno przez skrypt walidacji', () => {
    const cases = [
      {
        slug: 'nieznany-status',
        source: publishedSource({ status: '"review"' }),
        cover: true,
        field: 'pole status',
      },
      {
        slug: 'obcy-import',
        source: `import secret from "../poza-wpisem"\n${publishedSource()}`,
        cover: true,
        field: 'pole import',
      },
      {
        slug: 'brak-okladki',
        source: publishedSource(),
        cover: false,
        field: 'pole cover.file',
      },
    ] as const

    for (const testCase of cases) {
      const postsDir = tempPosts()
      writePost(postsDir, testCase.slug, testCase.source, testCase.cover)
      const result = spawnSync(process.execPath, ['scripts/check-content.mjs'], {
        cwd: process.cwd(),
        encoding: 'utf8',
        env: { ...process.env, CONTENT_POSTS_DIR: postsDir, CONTENT_TODAY: TODAY },
      })
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(testCase.field)
      expect(result.stderr).toContain(`${testCase.slug}/index.mdx`)
      expect(result.stderr).not.toContain(SECRET)
      expect(result.stdout).not.toContain(SECRET)
    }
  })

  it('AC01-P: skrypt walidacji przyjmuje poprawny wpis do katalogu publicznego', () => {
    const postsDir = tempPosts()
    writePost(postsDir, 'publiczny-wpis', publishedSource())
    const result = spawnSync(process.execPath, ['scripts/check-content.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, CONTENT_POSTS_DIR: postsDir, CONTENT_TODAY: TODAY },
    })
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Walidacja treści: OK')
    expect(result.stdout).toContain('publiczny-wpis')
  })

  it('AC01-B: skrypt przyjmuje równe daty i odrzuca wcześniejszą aktualizację', () => {
    const equalDir = tempPosts()
    writePost(equalDir, 'rowne-daty', publishedSource({ updatedAt: '"2026-12-20"' }))
    const equalResult = spawnSync(process.execPath, ['scripts/check-content.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, CONTENT_POSTS_DIR: equalDir, CONTENT_TODAY: TODAY },
    })
    expect(equalResult.status).toBe(0)
    expect(equalResult.stdout).toContain('rowne-daty')

    const earlierDir = tempPosts()
    writePost(
      earlierDir,
      'wczesniejsza-aktualizacja',
      publishedSource({ updatedAt: '"2026-12-19"' }),
    )
    const earlierResult = spawnSync(process.execPath, ['scripts/check-content.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, CONTENT_POSTS_DIR: earlierDir, CONTENT_TODAY: TODAY },
    })
    expect(earlierResult.status).toBe(1)
    expect(earlierResult.stderr).toContain('pole updatedAt')
    expect(earlierResult.stderr).toContain('wczesniejsza-aktualizacja/index.mdx')
    expect(earlierResult.stderr).not.toContain(SECRET)
  })
})
