import { categoryLabel, formatLabel } from '@/features/content/post-labels.ts'
import type { PostCard } from '@/features/content/to-card.ts'
import styles from './ArticleCard.module.css'

type ArticleCardProps = {
  card: PostCard
  readAlsoSourceSlug?: string
}

export function ArticleCard({ card, readAlsoSourceSlug }: ArticleCardProps) {
  return (
    <a
      className={styles.card}
      href={card.href}
      data-testid="article-card"
      data-slug={card.slug}
      data-href={card.href}
      data-minutes={String(card.minutes)}
      {...(readAlsoSourceSlug
        ? {
            'data-telemetry-read-also-source': readAlsoSourceSlug,
            'data-telemetry-read-also-target': card.slug,
          }
        : {})}
    >
      <span className={styles.media} data-testid="article-card-cover">
        {/* Dekoracyjna okładka w linku — puste alt, żeby nie powielać nazwy dostępnej. */}
        <img className={styles.cover} src={card.coverUrl} alt="" decoding="async" />
      </span>
      <span className={styles.copy}>
        <span className={styles.label}>{categoryLabel(card.category)}</span>
        <h2 className={styles.title}>{card.title}</h2>
        <p className={styles.meta}>
          {formatLabel(card.format)} · {card.minutes} min czytania
        </p>
        <p className={styles.lead}>{card.lead}</p>
      </span>
    </a>
  )
}
