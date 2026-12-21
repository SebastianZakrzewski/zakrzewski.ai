import { categoryLabel, formatLabel } from '@/features/content/post-labels.ts'
import type { PostCard } from '@/features/content/to-card.ts'
import { experimentLinkLabel, experimentStatusLabel } from '@/features/lab/experiment-labels.ts'
import styles from './ArticleCard.module.css'

type ArticleCardLayout = 'stack' | 'horizontal'

type ArticleCardProps = {
  card: PostCard
  readAlsoSourceSlug?: string
  layout?: ArticleCardLayout
}

export function ArticleCard({ card, readAlsoSourceSlug, layout = 'stack' }: ArticleCardProps) {
  const planExperiment = card.format === 'experiment' && card.experimentStage === 'plan'
  const experimentStatus =
    card.experimentStage !== undefined ? experimentStatusLabel(card.experimentStage) : undefined
  const experimentCta =
    card.experimentStage !== undefined ? experimentLinkLabel(card.experimentStage) : undefined

  return (
    <a
      className={layout === 'horizontal' ? `${styles.card} ${styles.horizontal}` : styles.card}
      href={card.href}
      data-testid="article-card"
      data-layout={layout}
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
        <img
          className={styles.cover}
          src={card.coverUrl}
          alt=""
          decoding="async"
          style={card.coverCrop ? { objectPosition: card.coverCrop } : undefined}
        />
      </span>
      <span className={styles.copy}>
        <span className={styles.label}>{categoryLabel(card.category)}</span>
        <h2 className={styles.title}>{card.title}</h2>
        <p className={styles.meta}>
          {planExperiment
            ? formatLabel(card.format)
            : card.experimentStage
              ? experimentStatusLabel(card.experimentStage)
              : formatLabel(card.format)}{' '}
          · {card.minutes} min czytania
        </p>
        {planExperiment && experimentStatus ? (
          <p className={styles.experimentStatus} data-testid="article-card-experiment-status">
            {experimentStatus}
          </p>
        ) : null}
        {card.experimentQuestion ? (
          <p className={styles.experimentQuestion} data-testid="article-card-research-question">
            {card.experimentQuestion}
          </p>
        ) : null}
        <p className={styles.lead}>{card.lead}</p>
        {planExperiment && experimentCta ? (
          <p className={styles.experimentCta} data-testid="article-card-experiment-cta">
            {experimentCta}
          </p>
        ) : null}
      </span>
    </a>
  )
}
