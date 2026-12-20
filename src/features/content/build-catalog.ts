import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { loadContentCatalog, type CatalogOptions } from './catalog.ts'
import { countPlainWords } from './count-plain-words.ts'
import { extractMdxBody } from './extract-mdx-body.ts'
import {
  extractMdxHeadings,
  tableOfContentsForHeadings,
  type TocEntry,
} from './extract-mdx-headings.ts'
import type { ValidatedDraft, ValidatedPublishedPost } from './post-schema.ts'
import {
  buildSearchIndexRecords,
  searchIndexHash,
  searchIndexPublicPath,
  type SearchIndexPayload,
} from './search-index.ts'
import { readingMinutes } from './reading-time.ts'
import { sortPublicPosts } from './sort-public-posts.ts'

export type BuildCatalogOptions = CatalogOptions & {
  generatedDir?: string
  publicAssetsDir?: string
  publicSearchDir?: string
}

export type BuildCatalogResult = {
  publicPosts: ValidatedPublishedPost[]
  draftPosts: ValidatedDraft[]
  searchIndexPath: string
  searchIndexHash: string
}

function cleanDir(path: string): void {
  rmSync(path, { recursive: true, force: true })
  mkdirSync(path, { recursive: true })
}

function copyPublishedCover(
  post: ValidatedPublishedPost,
  postsDir: string,
  publicAssetsDir: string,
): void {
  const targetDir = join(publicAssetsDir, post.slug)
  mkdirSync(targetDir, { recursive: true })
  const source = join(postsDir, post.slug, post.cover.file)
  copyFileSync(source, join(targetDir, post.cover.file))
}

function posixImportPath(fromFile: string, targetFile: string): string {
  const rel = relative(dirname(fromFile), targetFile).replaceAll('\\', '/')
  return rel.startsWith('.') ? rel : `./${rel}`
}

function escapeTsString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

function writePublicMdxModule(
  generatedDir: string,
  posts: ValidatedPublishedPost[],
  postsDir: string,
): void {
  const outFile = join(generatedDir, 'public-mdx.ts')
  if (posts.length === 0) {
    writeFileSync(
      outFile,
      `// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ComponentType } from 'react'

export const publicMdxBySlug: Record<string, { Component: ComponentType; post: unknown }> = {}
`,
      'utf8',
    )
    return
  }
  const imports = posts
    .map((post, index) => {
      const mdxPath = join(postsDir, post.slug, 'index.mdx')
      const importPath = posixImportPath(outFile, mdxPath)
      return `import PublicMdx${index}, { post as postMeta${index} } from '${escapeTsString(importPath)}'`
    })
    .join('\n')

  const entries = posts
    .map(
      (post, index) =>
        `  '${escapeTsString(post.slug)}': { Component: PublicMdx${index}, post: postMeta${index} },`,
    )
    .join('\n')

  const source = `// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
${imports}

export const publicMdxBySlug = {
${entries}
} as const
`
  writeFileSync(outFile, source, 'utf8')
}

function writeContentBuildModule(
  generatedDir: string,
  publicPosts: ValidatedPublishedPost[],
  minutesBySlug: Map<string, number>,
  tocBySlug: Map<string, TocEntry[]>,
  searchIndexPath: string,
  searchHash: string,
): void {
  const serializedPublic = JSON.stringify(publicPosts, null, 2)
  const serializedMinutes = JSON.stringify(Object.fromEntries(minutesBySlug), null, 2)
  const serializedToc = JSON.stringify(Object.fromEntries(tocBySlug), null, 2)
  const source = `// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedPublishedPost } from '../post-schema.ts'
import type { TocEntry } from '../extract-mdx-headings.ts'

export const publicPosts = ${serializedPublic} as ValidatedPublishedPost[]

export const readingMinutesBySlug = ${serializedMinutes} as Record<string, number>

export const tableOfContentsBySlug = ${serializedToc} as Record<string, TocEntry[]>

export const searchIndexPublicPath = '${escapeTsString(searchIndexPath)}'

export const searchIndexHash = '${escapeTsString(searchHash)}'
`
  writeFileSync(join(generatedDir, 'content-build.ts'), source, 'utf8')
}

function hashFile(path: string): string {
  const data = readFileSync(path)
  return createHash('sha256').update(data).digest('hex').slice(0, 12)
}

export function buildContentArtifacts(options: BuildCatalogOptions = {}): BuildCatalogResult {
  const cwd = options.cwd ?? process.cwd()
  const postsDir = resolve(cwd, options.postsDir ?? 'content/posts')
  const generatedDir = resolve(cwd, options.generatedDir ?? 'src/features/content/generated')
  const publicAssetsDir = resolve(cwd, options.publicAssetsDir ?? 'public/posts')
  const publicSearchDir = resolve(cwd, options.publicSearchDir ?? 'public/search')

  const catalog = loadContentCatalog({ ...options, postsDir, cwd })
  const publicPosts = sortPublicPosts(catalog.publicPosts)
  const draftPosts = catalog.posts.filter((post): post is ValidatedDraft => post.status === 'draft')

  cleanDir(publicAssetsDir)
  cleanDir(publicSearchDir)
  mkdirSync(generatedDir, { recursive: true })

  for (const post of publicPosts) {
    copyPublishedCover(post, postsDir, publicAssetsDir)
  }

  const bodyTextBySlug = new Map<string, string>()
  const minutesBySlug = new Map<string, number>()
  const tocBySlug = new Map<string, TocEntry[]>()
  for (const post of publicPosts) {
    const source = readFileSync(join(postsDir, post.slug, 'index.mdx'), 'utf8')
    const body = extractMdxBody(source)
    bodyTextBySlug.set(post.slug, body)
    minutesBySlug.set(post.slug, readingMinutes(countPlainWords(body)))
    tocBySlug.set(post.slug, tableOfContentsForHeadings(extractMdxHeadings(body)))
  }

  const indexPayload: SearchIndexPayload = {
    version: 1,
    records: buildSearchIndexRecords(publicPosts, bodyTextBySlug, minutesBySlug),
  }
  const hash = searchIndexHash(indexPayload)
  const indexPublicPath = searchIndexPublicPath(hash)
  const indexFile = join(publicSearchDir, `index.${hash}.json`)
  writeFileSync(indexFile, `${JSON.stringify(indexPayload, null, 2)}\n`, 'utf8')

  writePublicMdxModule(generatedDir, publicPosts, postsDir)
  writeContentBuildModule(
    generatedDir,
    publicPosts,
    minutesBySlug,
    tocBySlug,
    indexPublicPath,
    hash,
  )

  writeFileSync(
    join(generatedDir, 'build-fingerprint.json'),
    `${JSON.stringify(
      {
        publicSlugs: publicPosts.map((post) => post.slug),
        assetHashes: Object.fromEntries(
          publicPosts.map((post) => [
            post.slug,
            hashFile(join(publicAssetsDir, post.slug, post.cover.file)),
          ]),
        ),
        searchIndexHash: hash,
      },
      null,
      2,
    )}\n`,
    'utf8',
  )

  return {
    publicPosts,
    draftPosts,
    searchIndexPath: indexPublicPath,
    searchIndexHash: hash,
  }
}

export function listGeneratedPublicAssetFiles(publicAssetsDir: string): string[] {
  const files: string[] = []
  const root = resolve(publicAssetsDir)
  for (const slug of readdirSync(root)) {
    const slugDir = join(root, slug)
    for (const name of readdirSync(slugDir)) {
      files.push(join(slugDir, name))
    }
  }
  return files
}
