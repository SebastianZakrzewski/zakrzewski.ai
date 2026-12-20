import { notFound } from 'next/navigation'
import type { ComponentType } from 'react'
import { publicPosts } from './generated/content-build.ts'
import { publicMdxBySlug } from './generated/public-mdx.ts'

export type PublicPostEntry = {
  slug: string
  post: (typeof publicPosts)[number]
  Component: ComponentType
}

export function listPublicPostSlugs(): string[] {
  return publicPosts.map((post) => post.slug)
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
