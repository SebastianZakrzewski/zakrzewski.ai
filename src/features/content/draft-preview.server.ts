import { readFileSync, realpathSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { evaluateSync } from '@mdx-js/mdx'
import * as runtime from 'react/jsx-runtime'
import type { ComponentType } from 'react'
import { loadContentCatalog } from './catalog.ts'
import { contentPostsDir } from './content-paths.ts'
import { extractMdxBody } from './extract-mdx-body.ts'
import { parsePostDeclaration } from './parse-post-declaration.ts'
import { isInside } from './path-containment.ts'
import type { ValidatedDraft } from './post-schema.ts'

export type DraftPreviewCover = { file: string; alt: string }

export type DraftPreviewEntry = {
  slug: string
  title: string
  cover?: DraftPreviewCover
  Component: ComponentType
}

function catalogOptions() {
  return {
    postsDir: process.env.CONTENT_POSTS_DIR ?? 'content/posts',
    today: process.env.CONTENT_TODAY,
  }
}

function findDraft(slug: string): ValidatedDraft | undefined {
  const draft = loadContentCatalog(catalogOptions()).posts.find(
    (post): post is ValidatedDraft => post.status === 'draft' && post.slug === slug,
  )
  return draft
}

function readDraftSource(slug: string): { file: string; source: string } | undefined {
  const draft = findDraft(slug)
  if (!draft) return undefined
  const postsRoot = contentPostsDir()
  const indexPath = join(postsRoot, slug, 'index.mdx')
  try {
    const source = readFileSync(indexPath, 'utf8')
    return { file: indexPath, source }
  } catch {
    return undefined
  }
}

function draftCoverFromSource(source: string, file: string): DraftPreviewCover | undefined {
  const parsed = parsePostDeclaration(source, file)
  if ('issues' in parsed) return undefined
  const cover = parsed.data.cover
  if (!cover || typeof cover !== 'object' || !('file' in cover) || !('alt' in cover)) {
    return undefined
  }
  const coverFile = cover.file
  const coverAlt = cover.alt
  if (typeof coverFile !== 'string' || typeof coverAlt !== 'string') return undefined
  if (!coverFile.trim() || !coverAlt.trim()) return undefined
  return { file: coverFile, alt: coverAlt }
}

function compileDraftBody(source: string): ComponentType {
  const body = extractMdxBody(source)
  const compiled = evaluateSync(body, {
    ...runtime,
    baseUrl: 'file:///preview/',
  }) as { default: ComponentType }
  return compiled.default
}

export function loadDraftPreview(slug: string): DraftPreviewEntry | undefined {
  const draft = findDraft(slug)
  const onDisk = readDraftSource(slug)
  if (!draft || !onDisk) return undefined
  const cover = draftCoverFromSource(onDisk.source, onDisk.file)
  return {
    slug,
    title: draft.title,
    cover,
    Component: compileDraftBody(onDisk.source),
  }
}

export function readDraftCoverAsset(slug: string, requestedFile: string): Buffer | undefined {
  if (!requestedFile || basename(requestedFile) !== requestedFile) return undefined
  if (requestedFile === 'index.mdx' || requestedFile.endsWith('.mdx')) return undefined

  const onDisk = readDraftSource(slug)
  if (!onDisk) return undefined
  const cover = draftCoverFromSource(onDisk.source, onDisk.file)
  if (!cover || cover.file !== requestedFile) return undefined

  const postsRoot = contentPostsDir()
  const postDir = resolve(postsRoot, slug)
  const candidate = resolve(postDir, requestedFile)

  let realPostDir: string
  let realFile: string
  try {
    realPostDir = realpathSync(postDir)
    realFile = realpathSync(candidate)
  } catch {
    return undefined
  }

  if (!isInside(realPostDir, realFile)) return undefined

  try {
    return readFileSync(realFile)
  } catch {
    return undefined
  }
}
