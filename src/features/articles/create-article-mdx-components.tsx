import type { MDXComponents } from 'mdx/types'
import type { TocEntry } from '@/features/content/extract-mdx-headings.ts'
import { useMDXComponents } from '@/mdx-components.tsx'

export function createArticleMdxComponents(toc: TocEntry[]): MDXComponents {
  let index = 0
  const nextId = () => {
    const entry = toc[index]
    index += 1
    return entry?.id ?? `sekcja-${index}`
  }
  const base = useMDXComponents()

  return {
    ...base,
    h2: (props) => <h2 id={nextId()} tabIndex={-1} {...props} />,
    h3: (props) => <h3 id={nextId()} tabIndex={-1} {...props} />,
  }
}
