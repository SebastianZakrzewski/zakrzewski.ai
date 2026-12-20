import { notFound } from 'next/navigation'
import type { ComponentType } from 'react'
import { draftPosts } from './generated/content-build.ts'
import { previewMdxBySlug } from './generated/preview-mdx.ts'

export type PreviewCover = { file: string; alt: string }

export type PreviewPostEntry = {
  slug: string
  title: string
  cover?: PreviewCover
  Component: ComponentType
}

export function listPreviewPostSlugs(): string[] {
  return draftPosts.map((post) => post.slug)
}

export function getPreviewPost(slug: string): PreviewPostEntry | undefined {
  const metadata = draftPosts.find((post) => post.slug === slug)
  const mdxModule = previewMdxBySlug[slug as keyof typeof previewMdxBySlug]
  if (!metadata || !mdxModule) return undefined
  const declared = mdxModule.post as { cover?: PreviewCover }
  return {
    slug,
    title: metadata.title,
    cover: declared.cover,
    Component: mdxModule.Component,
  }
}

export function requirePreviewPost(slug: string): PreviewPostEntry {
  const entry = getPreviewPost(slug)
  if (!entry) notFound()
  return entry
}
