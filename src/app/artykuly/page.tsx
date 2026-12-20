import { filterPostCards } from '@/features/content/filter-post-cards.ts'
import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import { ArchiveListing } from '@/features/archive/ArchiveListing.tsx'
import { ArchiveReturnCoordinator } from '@/features/archive/ArchiveReturnCoordinator.tsx'
import { parseVisibleGridParam, splitArchiveSections } from '@/features/archive/archive-layout.ts'
import { parseArchiveFilterParams } from '@/features/archive/parse-archive-filters.ts'
import { ArchiveActiveFilters } from '@/features/archive/ArchiveActiveFilters.tsx'
import { ArchiveFilterFocus } from '@/features/archive/ArchiveFilterFocus.tsx'
import {
  ARCHIVE_CATEGORY_SELECT_ID,
  ARCHIVE_FORMAT_SELECT_ID,
  ArchiveFilters,
} from '@/features/archive/ArchiveFilters.tsx'
import styles from '../page-shell.module.css'
import archiveStyles from '@/features/archive/archive.module.css'

type ArticlesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function readParam(params: Record<string, string | string[] | undefined>, key: string): string {
  const value = params[key]
  return typeof value === 'string' ? value : ''
}

export default async function ArticlesPage({ searchParams }: ArticlesPageProps) {
  const params = await searchParams
  const categoryParam = readParam(params, 'kategoria')
  const formatParam = readParam(params, 'format')
  const { category, format, hasActiveFilters } = parseArchiveFilterParams(
    categoryParam,
    formatParam,
  )
  const visibleParam = readParam(params, 'widoczne')
  const cards = listPublicPostCards()
  const filtered = filterPostCards(cards, category, format)
  const sections = splitArchiveSections(filtered, hasActiveFilters)
  const gridTotal = sections.gridCards.length
  const gridSlugs = sections.gridCards.map((card) => card.slug)
  const visibleGridCount = parseVisibleGridParam(visibleParam, gridTotal)

  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilterFocus
        filterKey={`${categoryParam}|${formatParam}`}
        categorySelectId={ARCHIVE_CATEGORY_SELECT_ID}
        formatSelectId={ARCHIVE_FORMAT_SELECT_ID}
      />
      <ArchiveFilters showControls={cards.length > 0} />
      {hasActiveFilters ? (
        <ArchiveActiveFilters category={category} format={format} matchCount={filtered.length} />
      ) : null}
      {cards.length === 0 ? (
        <p className={archiveStyles.empty}>Brak publikacji w bieżącym katalogu.</p>
      ) : filtered.length === 0 ? (
        <p className={archiveStyles.empty}>Brak publikacji dla tych filtrów.</p>
      ) : (
        <ArchiveReturnCoordinator
          categoryParam={categoryParam}
          formatParam={formatParam}
          visibleGridCount={visibleGridCount}
          gridTotal={gridTotal}
          gridSlugs={gridSlugs}
          visibleParam={visibleParam}
        >
          <ArchiveListing
            key={`${categoryParam}|${formatParam}|${visibleGridCount}`}
            cards={filtered}
            categoryParam={categoryParam}
            formatParam={formatParam}
            visibleGridCount={visibleGridCount}
          />
        </ArchiveReturnCoordinator>
      )}
    </main>
  )
}
