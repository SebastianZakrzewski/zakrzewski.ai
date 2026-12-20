import { notFound } from 'next/navigation'
import type { ComponentType } from 'react'
import type { TocEntry } from './extract-mdx-headings.ts'
import * as contentBuild from './generated/content-build.ts'
import { publicPosts, readingMinutesBySlug } from './generated/content-build.ts'
import { publicMdxBySlug } from './generated/public-mdx.ts'
import { relatedPosts } from './related-posts.ts'
import { toCard, type PostCard } from './to-card.ts'

export type PublicPostEntry = {
  slug: string
  post: (typeof publicPosts)[number]
  Component: ComponentType
}

export function listPublicPostSlugs(): string[] {
  return publicPosts.map((post) => post.slug)
}

export function publicReadingMinutes(slug: string): number {
  return readingMinutesBySlug[slug] ?? 1
}

export function listPublicPostCards(): PostCard[] {
  return publicPosts.map((post) => toCard(post, publicReadingMinutes(post.slug)))
}

function tableOfContentsBySlug(): Record<string, TocEntry[]> {
  if (!('tableOfContentsBySlug' in contentBuild)) return {}
  return (contentBuild as { tableOfContentsBySlug: Record<string, TocEntry[]> })
    .tableOfContentsBySlug
}

export function getTableOfContents(slug: string): TocEntry[] {
  return tableOfContentsBySlug()[slug] ?? []
}

export function listRelatedPostCards(slug: string, limit = 2): PostCard[] {
  return relatedPosts(slug, limit).map((post) => toCard(post, publicReadingMinutes(post.slug)))
}

export function getPublicPost(slug: string): PublicPostEntry | undefined {
  const metadata = publicPosts.find((post) => post.slug === slug)
  const mdxModule = publicMdxBySlug[slug as keyof typeof publicMdxBySlug]
  if (!metadata || !mdxModule) return undefined
  return {
    slug,
    post: metadata,
    Component: mdxModule.Component,
  }
}

export function requirePublicPost(slug: string): PublicPostEntry {
  const entry = getPublicPost(slug)
  if (!entry) notFound()
  return entry
}
