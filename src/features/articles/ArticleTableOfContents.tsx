import type { TocEntry } from '@/features/content/extract-mdx-headings.ts'
import { ArticleTocEnhancement } from './ArticleTocEnhancement.tsx'
import styles from './article.module.css'

type ArticleTableOfContentsProps = {
  entries: TocEntry[]
}

export function ArticleTableOfContents({ entries }: ArticleTableOfContentsProps) {
  if (entries.length === 0) return null

  return (
    <ArticleTocEnhancement>
      <nav className={styles.toc} data-testid="article-toc" aria-label="Spis treści">
        <details className={styles.tocDetails} data-testid="article-toc-details">
          <summary className={styles.tocSummary} data-testid="article-toc-toggle">
            Spis treści
          </summary>
          <ol className={styles.tocList} data-testid="article-toc-list">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className={entry.level === 3 ? styles.tocItemNested : styles.tocItem}
              >
                <a
                  className={styles.tocLink}
                  href={`#${entry.id}`}
                  data-testid="article-toc-link"
                  data-heading-id={entry.id}
                >
                  {entry.text}
                </a>
              </li>
            ))}
          </ol>
        </details>
      </nav>
    </ArticleTocEnhancement>
  )
}
