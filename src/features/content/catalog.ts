import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { ContentValidationError, contentIssue, type ContentIssue } from './content-error.ts'
import type { ValidatedPublishedPost, ValidatedPost } from './post-schema.ts'
import { validatePost } from './validate-post.ts'

export type CatalogOptions = {
  postsDir?: string
  today?: string
  cwd?: string
}

export type ContentCatalog = {
  posts: ValidatedPost[]
  publicPosts: ValidatedPublishedPost[]
}

function localToday(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function displayPath(cwd: string, absolutePath: string): string {
  const relativePath = relative(cwd, absolutePath)
  return relativePath && !relativePath.startsWith('..') ? relativePath : absolutePath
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

export function assertUniqueSlugs(entries: Array<{ slug: string; file: string }>): ContentIssue[] {
  const seen = new Map<string, string>()
  const issues: ContentIssue[] = []
  for (const entry of entries) {
    const previous = seen.get(entry.slug)
    if (previous) {
      issues.push(contentIssue(entry.file, 'slug', 'slug musi być unikalny'))
      issues.push(contentIssue(previous, 'slug', 'slug musi być unikalny'))
    } else {
      seen.set(entry.slug, entry.file)
    }
  }
  return issues
}

export function loadContentCatalog(options: CatalogOptions = {}): ContentCatalog {
  const cwd = options.cwd ?? process.cwd()
  const postsDir = resolve(cwd, options.postsDir ?? 'content/posts')
  const today = options.today ?? localToday()
  const issues: ContentIssue[] = []
  const posts: ValidatedPost[] = []

  let realPostsDir: string
  try {
    realPostsDir = realpathSync(postsDir)
  } catch {
    throw new ContentValidationError([
      contentIssue(displayPath(cwd, postsDir), 'posts', 'katalog wpisów musi być dostępny'),
    ])
  }

  let names: string[] = []
  try {
    names = readdirSync(postsDir)
  } catch {
    throw new ContentValidationError([
      contentIssue(displayPath(cwd, postsDir), 'posts', 'katalog wpisów musi być dostępny'),
    ])
  }

  const loaded: Array<{ slug: string; file: string }> = []

  for (const name of names) {
    if (name === '.gitkeep' || name.startsWith('.')) continue
    const postDir = join(postsDir, name)
    let realPostDir: string
    try {
      realPostDir = realpathSync(postDir)
    } catch {
      issues.push(
        contentIssue(displayPath(cwd, postDir), 'slug', 'katalog wpisu musi być dostępny'),
      )
      continue
    }
    if (!isInside(realPostsDir, realPostDir)) {
      issues.push(
        contentIssue(
          displayPath(cwd, postDir),
          'slug',
          'katalog wpisu musi pozostać wewnątrz content/posts',
        ),
      )
      continue
    }
    if (!statSync(postDir).isDirectory()) {
      issues.push(
        contentIssue(
          displayPath(cwd, postDir),
          'slug',
          'wpis musi znajdować się w katalogu o nazwie sluga',
        ),
      )
      continue
    }

    const indexPath = join(postDir, 'index.mdx')
    const file = displayPath(cwd, indexPath)
    loaded.push({ slug: name, file })

    let source: string
    try {
      source = readFileSync(indexPath, 'utf8')
    } catch {
      issues.push(contentIssue(file, 'post', 'katalog wpisu musi zawierać plik index.mdx'))
      continue
    }

    const result = validatePost({ slug: name, postDir, file, source, today })
    issues.push(...result.issues)
    if (result.post) posts.push(result.post)
  }

  issues.push(...assertUniqueSlugs(loaded))

  if (issues.length > 0) throw new ContentValidationError(issues)

  return {
    posts,
    publicPosts: posts.filter(
      (post): post is ValidatedPublishedPost => post.status === 'published',
    ),
  }
}

export function listPublicPosts(options: CatalogOptions = {}): ValidatedPublishedPost[] {
  return loadContentCatalog(options).publicPosts
}

export function validateContentOrThrow(options: CatalogOptions = {}): ContentCatalog {
  return loadContentCatalog(options)
}
