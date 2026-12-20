import { existsSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { contentIssue, type ContentIssue } from './content-error.ts'
import { parsePostDeclaration } from './parse-post-declaration.ts'
import {
  AUTHOR_ID,
  POST_STATUSES,
  SLUG_PATTERN,
  postMetadataSchema,
  type ValidatedPost,
} from './post-schema.ts'
import { foreignImportIssue, isLocalModuleSpecifier, scanMdxImports } from './scan-mdx-imports.ts'
import {
  validateExperimentResultsBody,
  validateExperimentResultsDates,
} from './validate-experiment.ts'

export type ValidatePostOptions = {
  slug: string
  postDir: string
  file: string
  source: string
  today: string
}

function isInside(parent: string, child: string): boolean {
  const pathFromParent = relative(parent, child)
  return (
    pathFromParent === '' ||
    (!pathFromParent.startsWith(`..${sep}`) &&
      pathFromParent !== '..' &&
      !isAbsolute(pathFromParent))
  )
}

function fieldFromZodPath(path: PropertyKey[]): string {
  if (path.length === 0) return 'post'
  return path.map(String).join('.')
}

function ruleFromZodIssue(issue: { code: string; path: PropertyKey[]; message: string }): string {
  const field = fieldFromZodPath(issue.path)
  if (field === 'status') return 'dozwolone statusy to draft i published'
  if (field === 'author') return `identyfikator autora musi być równy ${AUTHOR_ID}`
  if (field === 'category') return 'kategoria musi być jedną z wartości ai, technology, business'
  if (field === 'format') return 'format musi być jednym z dozwolonych formatów publikacji'
  if (field === 'series') return 'seria może przyjąć wyłącznie wartość laboratory'
  if (field === 'experiment.question') return 'eksperyment wymaga pytania badawczego'
  if (field === 'experiment.stage') return 'eksperyment wymaga etapu plan lub results'
  if (field === 'publishedAt' || field === 'updatedAt')
    return 'data musi być kalendarzowa w formacie YYYY-MM-DD'
  if (field === 'cover.file') return 'okładka wymaga nazwy pliku w katalogu wpisu'
  if (field === 'cover.alt') return 'okładka wymaga niepustego opisu alternatywnego'
  if (field.startsWith('experiment.')) {
    return issue.message || 'pole wyników eksperymentu jest niekompletne lub niepoprawne'
  }
  if (field === 'experiment') return 'eksperyment wymaga pytania i etapu plan lub results'
  if (issue.code === 'unrecognized_keys') return 'metadane zawierają niedozwolone pole'
  return issue.message || 'wartość nie spełnia kontraktu metadanych'
}

function uniqueStrings(values: string[]): boolean {
  return new Set(values).size === values.length
}

function resolveCoverPath(postDir: string, coverFile: string): string | undefined {
  if (isAbsolute(coverFile) || coverFile.includes('\0')) return undefined
  const resolved = resolve(postDir, coverFile)
  if (!isInside(postDir, resolved)) return undefined
  return resolved
}

function checkCoverFile(postDir: string, coverFile: string, file: string): ContentIssue[] {
  const resolved = resolveCoverPath(postDir, coverFile)
  if (!resolved) {
    return [contentIssue(file, 'cover.file', 'plik okładki musi pozostać w katalogu wpisu')]
  }
  if (!existsSync(resolved)) {
    return [contentIssue(file, 'cover.file', 'plik okładki musi istnieć w katalogu wpisu')]
  }

  const realPostDir = realpathSync(postDir)
  const realCover = realpathSync(resolved)
  if (!isInside(realPostDir, realCover)) {
    return [
      contentIssue(
        file,
        'cover.file',
        'plik okładki po rozwiązaniu ścieżki musi pozostać w katalogu wpisu',
      ),
    ]
  }
  if (!statSync(realCover).isFile()) {
    return [contentIssue(file, 'cover.file', 'okładka musi wskazywać zwykły plik')]
  }
  return []
}

function checkImportSpecifier(postDir: string, specifier: string, file: string): ContentIssue[] {
  if (!isLocalModuleSpecifier(specifier)) {
    return [foreignImportIssue(file)]
  }
  const resolved = resolve(postDir, specifier)
  if (!isInside(postDir, resolved)) {
    return [contentIssue(file, 'import', 'import nie może wychodzić poza katalog wpisu')]
  }
  if (
    !existsSync(resolved) &&
    !existsSync(`${resolved}.ts`) &&
    !existsSync(`${resolved}.tsx`) &&
    !existsSync(`${resolved}.js`)
  ) {
    return [contentIssue(file, 'import', 'lokalny import musi wskazywać istniejący plik wpisu')]
  }
  const realPostDir = realpathSync(postDir)
  const existing = [resolved, `${resolved}.ts`, `${resolved}.tsx`, `${resolved}.js`].find(
    (candidate) => existsSync(candidate),
  )
  if (existing) {
    const realTarget = realpathSync(existing)
    if (!isInside(realPostDir, realTarget)) {
      return [
        contentIssue(
          file,
          'import',
          'import po rozwiązaniu ścieżki musi pozostać w katalogu wpisu',
        ),
      ]
    }
  }
  return []
}

export function validatePost(options: ValidatePostOptions): {
  post?: ValidatedPost
  issues: ContentIssue[]
} {
  const { slug, postDir, file, source, today } = options
  const issues: ContentIssue[] = []

  if (!SLUG_PATTERN.test(slug)) {
    issues.push(
      contentIssue(file, 'slug', 'nazwa katalogu musi być unikalnym slugiem w formacie kebab-case'),
    )
  }

  const parsed = parsePostDeclaration(source, file)
  if ('issues' in parsed) return { issues: [...issues, ...parsed.issues] }

  if (Object.hasOwn(parsed.data, 'status') && parsed.data.status !== undefined) {
    if (
      typeof parsed.data.status !== 'string' ||
      !POST_STATUSES.includes(parsed.data.status as 'draft' | 'published')
    ) {
      issues.push(contentIssue(file, 'status', 'nieznany status zatrzymuje walidację'))
      return { issues }
    }
  }

  const schemaResult = postMetadataSchema.safeParse(parsed.data)
  if (!schemaResult.success) {
    for (const issue of schemaResult.error.issues) {
      issues.push(contentIssue(file, fieldFromZodPath(issue.path), ruleFromZodIssue(issue)))
    }
    return { issues }
  }

  const metadata = schemaResult.data
  const status = Object.hasOwn(metadata, 'status') ? (metadata.status ?? 'draft') : 'draft'

  if (metadata.tags && !uniqueStrings(metadata.tags)) {
    issues.push(contentIssue(file, 'tags', 'tagi muszą być unikalne'))
  }

  const imports = scanMdxImports(source, file)
  issues.push(...imports.issues)
  for (const specifier of imports.specifiers) {
    issues.push(...checkImportSpecifier(postDir, specifier, file))
  }

  if (status === 'draft') {
    if (!metadata.title) {
      issues.push(contentIssue(file, 'title', 'szkic wymaga niepustego tytułu'))
    }
    if (metadata.cover?.file) {
      issues.push(...checkCoverFile(postDir, metadata.cover.file, file))
    }
    if (issues.length > 0) return { issues }
    return {
      issues,
      post: { status: 'draft', slug, title: metadata.title as string, file },
    }
  }

  const requiredPublished: Array<[keyof typeof metadata, string]> = [
    ['title', 'publikacja wymaga niepustego tytułu'],
    ['lead', 'publikacja wymaga niepustego leadu'],
    ['author', 'publikacja wymaga poprawnego identyfikatora autora'],
    ['category', 'publikacja wymaga kategorii'],
    ['format', 'publikacja wymaga formatu'],
    ['publishedAt', 'publikacja wymaga daty pierwszej publikacji'],
    ['cover', 'publikacja wymaga okładki z plikiem i opisem alt'],
  ]
  for (const [field, rule] of requiredPublished) {
    if (metadata[field] === undefined) issues.push(contentIssue(file, field, rule))
  }

  if (metadata.publishedAt && metadata.publishedAt > today) {
    issues.push(contentIssue(file, 'publishedAt', 'przyszła data publikacji zatrzymuje wydanie'))
  }
  if (metadata.publishedAt && metadata.updatedAt && metadata.updatedAt < metadata.publishedAt) {
    issues.push(
      contentIssue(
        file,
        'updatedAt',
        'data aktualizacji nie może być wcześniejsza niż data publikacji',
      ),
    )
  }

  if (metadata.format === 'experiment') {
    if (metadata.series !== 'laboratory') {
      issues.push(contentIssue(file, 'series', 'eksperyment wymaga serii laboratory'))
    }
    if (!metadata.experiment) {
      issues.push(
        contentIssue(file, 'experiment', 'eksperyment wymaga pytania i etapu plan lub results'),
      )
    } else {
      if (!metadata.experiment.question?.trim()) {
        issues.push(
          contentIssue(file, 'experiment.question', 'eksperyment wymaga pytania badawczego'),
        )
      }
      if (!metadata.experiment.stage) {
        issues.push(
          contentIssue(file, 'experiment.stage', 'eksperyment wymaga etapu plan lub results'),
        )
      }
      if (metadata.experiment.stage === 'results' && metadata.publishedAt) {
        issues.push(
          ...validateExperimentResultsDates(
            file,
            metadata.publishedAt,
            metadata.updatedAt,
            metadata.experiment.resultsDate,
            today,
          ),
        )
        issues.push(...validateExperimentResultsBody(source, file))
      }
    }
  } else if (metadata.experiment) {
    issues.push(
      contentIssue(
        file,
        'experiment',
        'pole experiment jest dozwolone wyłącznie dla formatu experiment',
      ),
    )
  }

  if (metadata.cover?.file) {
    issues.push(...checkCoverFile(postDir, metadata.cover.file, file))
  }

  if (issues.length > 0) return { issues }

  return {
    issues,
    post: {
      status: 'published',
      slug,
      title: metadata.title as string,
      lead: metadata.lead as string,
      author: AUTHOR_ID,
      category: metadata.category as NonNullable<typeof metadata.category>,
      format: metadata.format as NonNullable<typeof metadata.format>,
      series: metadata.series,
      tags: metadata.tags ?? [],
      publishedAt: metadata.publishedAt as string,
      updatedAt: metadata.updatedAt,
      cover: metadata.cover as { file: string; alt: string },
      sources: metadata.sources ?? [],
      experiment: metadata.experiment,
      file,
    },
  }
}
