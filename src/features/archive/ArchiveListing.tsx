'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArticleCard } from '@/components/ArticleCard.tsx'
import type { PostCard } from '@/features/content/to-card.ts'
import {
  canShowMore,
  initialVisibleGridCount,
  nextVisibleGridCount,
  splitArchiveSections,
} from './archive-layout.ts'
import { parseArchiveFilterParams } from './parse-archive-filters.ts'
import styles from './archive.module.css'
import cardStyles from '@/components/ArticleCard.module.css'

type ArchiveListingProps = {
  cards: PostCard[]
  categoryParam: string
  formatParam: string
}

export function ArchiveListing({ cards, categoryParam, formatParam }: ArchiveListingProps) {
  const searchParams = useSearchParams()
  const filterKey = `${searchParams.get('kategoria') ?? ''}|${searchParams.get('format') ?? ''}`

  const { hasActiveFilters } = useMemo(
    () => parseArchiveFilterParams(categoryParam, formatParam),
    [categoryParam, formatParam],
  )

  const sections = useMemo(
    () => splitArchiveSections(cards, hasActiveFilters),
    [cards, hasActiveFilters],
  )

  const [visibleCount, setVisibleCount] = useState(() =>
    initialVisibleGridCount(sections.gridCards.length),
  )

  useEffect(() => {
    setVisibleCount(initialVisibleGridCount(sections.gridCards.length))
  }, [filterKey, sections.gridCards.length])

  const visibleGrid = sections.gridCards.slice(0, visibleCount)
  const showMore = canShowMore(visibleCount, sections.gridCards.length)

  return (
    <div className={styles.archive} data-testid="archive-listing">
      {sections.featured ? (
        <div className={styles.featured} data-testid="archive-featured">
          <ArticleCard card={sections.featured} />
        </div>
      ) : null}
      <div
        className={`z-archive ${cardStyles.grid} ${styles.gridReset}`}
        data-testid="article-card-list"
        {...(sections.pairUnderFeatured ? { 'data-count': '2' } : {})}
      >
        {visibleGrid.map((card) => (
          <ArticleCard key={card.slug} card={card} />
        ))}
      </div>
      {showMore ? (
        <div className={styles.more}>
          <button
            type="button"
            className={styles.loadMore}
            data-testid="archive-show-more"
            onClick={() => {
              setVisibleCount((current) => nextVisibleGridCount(current, sections.gridCards.length))
            }}
          >
            Pokaż więcej
          </button>
        </div>
      ) : null}
    </div>
  )
}
