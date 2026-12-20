import { notFound } from 'next/navigation'
import { loadDraftPreview, type DraftPreviewEntry } from './draft-preview.server.ts'

export type PreviewPostEntry = DraftPreviewEntry

export function getPreviewPost(slug: string): PreviewPostEntry | undefined {
  return loadDraftPreview(slug)
}

export function requirePreviewPost(slug: string): PreviewPostEntry {
  const entry = getPreviewPost(slug)
  if (!entry) notFound()
  return entry
}
