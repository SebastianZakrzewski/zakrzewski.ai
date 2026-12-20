import type { ValidatedPublishedPost } from '../content/post-schema.ts'
import styles from './article.module.css'

type ArticleSourcesProps = {
  sources: ValidatedPublishedPost['sources']
}

export function ArticleSources({ sources }: ArticleSourcesProps) {
  if (sources.length === 0) return null

  return (
    <details className={styles.sources} data-testid="article-sources" open>
      <summary className={styles.sourcesSummary}>Źródła i materiały dodatkowe</summary>
      <ul className={styles.sourcesList}>
        {sources.map((source) => (
          <li key={source.url}>
            <a className={styles.sourcesLink} href={source.url} rel="noreferrer">
              {source.title}
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}
