import { ArticleCard } from '@/components/ArticleCard.tsx'
import { listPublicPostCards } from '@/features/content/public-posts.server.ts'
import { ArchiveFilters } from '../../components/ArchiveFilters'
import styles from '../page-shell.module.css'
import cardStyles from '@/components/ArticleCard.module.css'

export default function ArticlesPage() {
  const cards = listPublicPostCards()
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilters />
      {cards.length === 0 ? (
        <p>Brak publikacji w bieżącym katalogu.</p>
      ) : (
        <div className={cardStyles.grid} data-testid="article-card-list">
          {cards.map((card) => (
            <ArticleCard key={card.slug} card={card} />
          ))}
        </div>
      )}
    </main>
  )
}
