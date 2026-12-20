import { Suspense } from 'react'
import { filterPostCards } from '@/features/content/filter-post-cards.ts'
import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import { ArchiveListing } from '@/features/archive/ArchiveListing.tsx'
import { parseArchiveFilterParams } from '@/features/archive/parse-archive-filters.ts'
import { ArchiveFilters } from '../../components/ArchiveFilters'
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
  const { category, format } = parseArchiveFilterParams(categoryParam, formatParam)
  const cards = listPublicPostCards()
  const filtered = filterPostCards(cards, category, format)

  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilters />
      {cards.length === 0 ? (
        <p className={archiveStyles.empty}>Brak publikacji w bieżącym katalogu.</p>
      ) : filtered.length === 0 ? (
        <p className={archiveStyles.empty}>Brak publikacji dla tych filtrów.</p>
      ) : (
        <Suspense fallback={<p className={archiveStyles.empty}>Ładowanie listy…</p>}>
          <ArchiveListing
            cards={filtered}
            categoryParam={categoryParam}
            formatParam={formatParam}
          />
        </Suspense>
      )}
    </main>
  )
}
