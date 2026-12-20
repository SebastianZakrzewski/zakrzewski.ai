import { createHash } from 'node:crypto'
import type { ValidatedPublishedPost } from './post-schema.ts'
import { publicCoverUrl } from './public-cover-url.ts'

export type SearchIndexRecord = {
  slug: string
  title: string
  tags: string[]
  text: string
  label: string
  minutes: number
  cover?: string
}

export type SearchIndexPayload = {
  version: 1
  records: SearchIndexRecord[]
}

export function buildSearchIndexRecords(
  posts: ValidatedPublishedPost[],
  bodyTextBySlug: Map<string, string>,
  minutesBySlug: Map<string, number>,
): SearchIndexRecord[] {
  return posts.map((post) => ({
    slug: post.slug,
    title: post.title,
    tags: post.tags,
    text: [post.lead, bodyTextBySlug.get(post.slug) ?? ''].filter(Boolean).join('\n'),
    label: post.format,
    minutes: minutesBySlug.get(post.slug) ?? 1,
    cover: publicCoverUrl(post.slug, post.cover.file),
  }))
}

export function searchIndexHash(payload: SearchIndexPayload): string {
  const canonical = JSON.stringify(payload)
  return createHash('sha256').update(canonical, 'utf8').digest('hex').slice(0, 12)
}

export function searchIndexPublicPath(hash: string): string {
  return `/search/index.${hash}.json`
}
