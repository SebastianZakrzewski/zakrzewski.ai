import type { PostCard } from '../content/to-card.ts'
import { experimentStatusLabel } from './experiment-labels.ts'
import { formatLabel } from './format-labels.ts'
import styles from './LabMaterialCard.module.css'

type LabMaterialCardProps = {
  card: PostCard
}

export function LabMaterialCard({ card }: LabMaterialCardProps) {
  const isExperiment = card.format === 'experiment'

  return (
    <a
      className={styles.card}
      href={card.href}
      data-testid="lab-material-card"
      data-slug={card.slug}
      data-href={card.href}
      data-format={card.format}
      data-minutes={String(card.minutes)}
    >
      {isExperiment && card.experimentStage ? (
        <p className={styles.badge} data-testid="lab-experiment-badge">
          {experimentStatusLabel(card.experimentStage)}
        </p>
      ) : null}
      <h3 className={styles.title}>{card.title}</h3>
      <p className={styles.meta}>
        {formatLabel(card.format)} · {card.minutes} min czytania
      </p>
      <p className={styles.lead}>{card.lead}</p>
    </a>
  )
}
