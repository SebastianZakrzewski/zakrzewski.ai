import type { PostCard } from '@/features/content/to-card.ts'
import styles from './ArticleCard.module.css'

type ArticleCardProps = {
  card: PostCard
}

export function ArticleCard({ card }: ArticleCardProps) {
  return (
    <a
      className={styles.card}
      href={card.href}
      data-testid="article-card"
      data-slug={card.slug}
      data-href={card.href}
      data-minutes={String(card.minutes)}
    >
      <h2 className={styles.title}>{card.title}</h2>
      <p className={styles.meta}>
        {card.format} · {card.minutes} min czytania
      </p>
      <p className={styles.lead}>{card.lead}</p>
    </a>
  )
}
