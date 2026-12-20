import { ArticleCard } from '@/components/ArticleCard.tsx'
import type { PostCard } from '@/features/content/to-card.ts'
import { canShowMore, nextVisibleGridCount, splitArchiveSections } from './archive-layout.ts'
import { parseArchiveFilterParams } from './parse-archive-filters.ts'
import { buildArchiveHref } from './build-archive-href.ts'
import styles from './archive.module.css'
import cardStyles from '@/components/ArticleCard.module.css'

type ArchiveListingProps = {
  cards: PostCard[]
  categoryParam: string
  formatParam: string
  visibleGridCount: number
}

export function ArchiveListing({
  cards,
  categoryParam,
  formatParam,
  visibleGridCount,
}: ArchiveListingProps) {
  const { category, format, hasActiveFilters } = parseArchiveFilterParams(
    categoryParam,
    formatParam,
  )
  const sections = splitArchiveSections(cards, hasActiveFilters)
  const gridTotal = sections.gridCards.length
  const visibleCount = Math.min(visibleGridCount, gridTotal)
  const visibleGrid = sections.gridCards.slice(0, visibleCount)
  const showMore = canShowMore(visibleCount, gridTotal)
  const moreHref = buildArchiveHref(category, format, nextVisibleGridCount(visibleCount, gridTotal))

  return (
    <div
      className={styles.archive}
      data-testid="archive-listing"
      data-archive-visible-grid={String(visibleCount)}
    >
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
          <a href={moreHref} className={styles.loadMore} data-testid="archive-show-more">
            Pokaż więcej
          </a>
        </div>
      ) : null}
    </div>
  )
}
