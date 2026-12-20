import { ArticleCard } from '@/components/ArticleCard.tsx'
import type { PostCard } from '@/features/content/to-card.ts'
import styles from './article.module.css'

type ArticleReadAlsoProps = {
  cards: PostCard[]
}

export function ArticleReadAlso({ cards }: ArticleReadAlsoProps) {
  if (cards.length === 0) return null

  return (
    <section
      className={styles.readAlso}
      data-testid="article-read-also"
      aria-labelledby="czytaj-takze-tytul"
    >
      <h2 id="czytaj-takze-tytul" className={styles.readAlsoTitle}>
        Czytaj także
      </h2>
      <div className={styles.readAlsoList} data-testid="article-read-also-list">
        {cards.map((card) => (
          <ArticleCard key={card.slug} card={card} />
        ))}
      </div>
    </section>
  )
}
