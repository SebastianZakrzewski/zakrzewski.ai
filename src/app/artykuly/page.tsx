import { filterPostCards } from '@/features/content/filter-post-cards.ts'
import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import { ArchiveFilterFocus } from '@/features/archive/ArchiveFilterFocus.tsx'
import {
  ARCHIVE_CATEGORY_SELECT_ID,
  ARCHIVE_FORMAT_SELECT_ID,
  ArchiveFilters,
} from '@/features/archive/ArchiveFilters.tsx'
import { ArchiveListRegion } from '@/features/archive/ArchiveListRegion.tsx'
import styles from '../page-shell.module.css'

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
  const cards = listPublicPostCards()
  const filtered = filterPostCards(cards, categoryParam, formatParam)

  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilterFocus
        filterKey={`${categoryParam}|${formatParam}`}
        categorySelectId={ARCHIVE_CATEGORY_SELECT_ID}
        formatSelectId={ARCHIVE_FORMAT_SELECT_ID}
      />
      <ArchiveFilters showControls={cards.length > 0} />
      <ArchiveListRegion
        serverCards={filtered}
        catalogTotal={cards.length}
        categoryParam={categoryParam}
        formatParam={formatParam}
      />
    </main>
  )
}
