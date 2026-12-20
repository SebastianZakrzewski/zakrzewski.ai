import Link from 'next/link'
import { CATEGORY_LABELS, FORMAT_LABELS } from '@/features/content/post-labels.ts'
import type { PostCategory, PostFormat } from '@/features/content/post-labels.ts'
import { buildArchiveHref } from './build-archive-href.ts'
import { formatArchiveResultCount } from './format-archive-result-count.ts'
import styles from './ArchiveFilters.module.css'

type ArchiveActiveFiltersProps = {
  category: PostCategory | ''
  format: PostFormat | ''
  matchCount: number
}

export function ArchiveActiveFilters({ category, format, matchCount }: ArchiveActiveFiltersProps) {
  const resultPhrase = formatArchiveResultCount(matchCount)
  const clearHref = buildArchiveHref('', '')

  return (
    <div className={styles.activeRow} data-testid="archive-active-filters">
      <ul className={styles.chipList} aria-label="Aktywne filtry">
        {category ? (
          <li className={styles.chip} data-testid="archive-filter-chip-kategoria">
            <span>{CATEGORY_LABELS[category]}</span>
            <Link
              replace
              href={buildArchiveHref('', format)}
              className={styles.chipRemove}
              data-testid="archive-filter-remove-kategoria"
              data-archive-filter-focus="kategoria"
              aria-label={`Usuń filtr kategoria ${CATEGORY_LABELS[category]}`}
            >
              ×
            </Link>
          </li>
        ) : null}
        {format ? (
          <li className={styles.chip} data-testid="archive-filter-chip-format">
            <span>{FORMAT_LABELS[format]}</span>
            <Link
              replace
              href={buildArchiveHref(category, '')}
              className={styles.chipRemove}
              data-testid="archive-filter-remove-format"
              data-archive-filter-focus="format"
              aria-label={`Usuń filtr format ${FORMAT_LABELS[format]}`}
            >
              ×
            </Link>
          </li>
        ) : null}
      </ul>
      <p
        className={styles.resultCount}
        data-testid="archive-result-count"
        aria-live="polite"
        aria-atomic="true"
      >
        {resultPhrase}
      </p>
      <Link
        replace
        href={clearHref}
        className={styles.clearLink}
        data-testid="archive-clear-filters"
        data-archive-filter-focus="kategoria"
      >
        Wyczyść filtry
      </Link>
    </div>
  )
}
