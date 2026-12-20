import { ArticleCard } from '@/components/ArticleCard.tsx'
import { filterPostCards } from '@/features/content/filter-post-cards.ts'
import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import { ArchiveFilters } from '../../components/ArchiveFilters'
import styles from '../page-shell.module.css'
import cardStyles from '@/components/ArticleCard.module.css'

type ArticlesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function readParam(params: Record<string, string | string[] | undefined>, key: string): string {
  const value = params[key]
  return typeof value === 'string' ? value : ''
}

export default async function ArticlesPage({ searchParams }: ArticlesPageProps) {
  const params = await searchParams
  const cards = listPublicPostCards()
  const filtered = filterPostCards(
    cards,
    readParam(params, 'kategoria'),
    readParam(params, 'format'),
  )
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilters />
      {cards.length === 0 ? (
        <p>Brak publikacji w bieżącym katalogu.</p>
      ) : filtered.length === 0 ? (
        <p>Brak publikacji dla tych filtrów.</p>
      ) : (
        <div className={cardStyles.grid} data-testid="article-card-list">
          {filtered.map((card) => (
            <ArticleCard key={card.slug} card={card} />
          ))}
        </div>
      )}
    </main>
  )
}
