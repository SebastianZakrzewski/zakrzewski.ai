import { describe, expect, it } from 'vitest'
import {
  extractMdxHeadings,
  tableOfContentsForHeadings,
} from '../src/features/content/extract-mdx-headings.ts'
describe('extractMdxHeadings', () => {
  it('nadaje unikalne identyfikatory powtarzającym się tytułom', () => {
    const headings = extractMdxHeadings(`## Cel\nTekst\n## Cel\n### Szczegóły`)
    expect(headings.map((entry) => entry.id)).toEqual(['cel', 'cel-2', 'szczegoly'])
  })

  it('ukrywa spis przy pojedynczej sekcji', () => {
    const single = tableOfContentsForHeadings(extractMdxHeadings('## Jedna sekcja'))
    expect(single).toEqual([])
    const many = tableOfContentsForHeadings(
      extractMdxHeadings('## Pierwsza\n## Druga\n### Podsekcja'),
    )
    expect(many).toHaveLength(3)
  })
})
