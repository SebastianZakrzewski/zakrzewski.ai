import { assignHeadingIds } from './heading-slug.ts'

export type TocEntry = {
  level: 2 | 3
  text: string
  id: string
}

export function extractMdxHeadings(body: string): TocEntry[] {
  const raw: Array<{ level: 2 | 3; text: string }> = []
  for (const line of body.split('\n')) {
    const trimmed = line.trim()
    const h3 = /^###\s+(.+)$/.exec(trimmed)
    if (h3) {
      raw.push({ level: 3, text: h3[1].trim() })
      continue
    }
    const h2 = /^##\s+(.+)$/.exec(trimmed)
    if (h2) {
      raw.push({ level: 2, text: h2[1].trim() })
    }
  }
  return assignHeadingIds(raw)
}

/** Spis treści pokazujemy dopiero przy kilku sekcjach (F05). */
export const MIN_TABLE_OF_CONTENTS_ENTRIES = 2

export function tableOfContentsForHeadings(headings: TocEntry[]): TocEntry[] {
  return headings.length >= MIN_TABLE_OF_CONTENTS_ENTRIES ? headings : []
}
