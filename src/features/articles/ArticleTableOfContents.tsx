'use client'

import { useCallback, useId, useState } from 'react'
import type { TocEntry } from '@/features/content/extract-mdx-headings.ts'
import styles from './article.module.css'

type ArticleTableOfContentsProps = {
  entries: TocEntry[]
}

export function ArticleTableOfContents({ entries }: ArticleTableOfContentsProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const navigate = useCallback((id: string) => {
    setOpen(false)
    const target = document.getElementById(id)
    if (!target) return
    history.replaceState(null, '', `#${id}`)
    target.scrollIntoView()
    target.focus({ preventScroll: true })
  }, [])

  if (entries.length === 0) return null

  return (
    <nav className={styles.toc} data-testid="article-toc" aria-label="Spis treści">
      <button
        type="button"
        className={styles.tocToggle}
        aria-expanded={open}
        aria-controls={panelId}
        data-testid="article-toc-toggle"
        onClick={() => {
          setOpen((value) => !value)
        }}
      >
        Spis treści
      </button>
      {open ? (
        <ol id={panelId} className={styles.tocList} data-testid="article-toc-list">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className={entry.level === 3 ? styles.tocItemNested : styles.tocItem}
            >
              <button
                type="button"
                className={styles.tocLink}
                data-testid="article-toc-link"
                data-heading-id={entry.id}
                onClick={() => {
                  navigate(entry.id)
                }}
              >
                {entry.text}
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </nav>
  )
}
