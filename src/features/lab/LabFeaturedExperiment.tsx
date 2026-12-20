import type { FeaturedLabExperiment } from './build-lab-series-view.ts'
import styles from './LabFeaturedExperiment.module.css'

type LabFeaturedExperimentProps = {
  experiment: FeaturedLabExperiment
}

export function LabFeaturedExperiment({ experiment }: LabFeaturedExperimentProps) {
  return (
    <article
      className={styles.featured}
      data-testid="lab-featured-experiment"
      data-slug={experiment.slug}
      data-href={experiment.href}
    >
      <img
        className={styles.cover}
        src={experiment.coverUrl}
        alt={experiment.coverAlt}
        width={640}
        height={360}
        decoding="async"
      />
      <div className={styles.body}>
        <p className={styles.status} data-testid="lab-featured-status">
          {experiment.statusLabel}
        </p>
        <p className={styles.meta} data-testid="lab-featured-minutes">
          {experiment.minutes} min czytania
        </p>
        <h2 className={styles.title}>{experiment.title}</h2>
        <p className={styles.question} data-testid="lab-featured-question">
          {experiment.question}
        </p>
        <a className={styles.link} href={experiment.href} data-testid="lab-featured-link">
          {experiment.linkLabel}
        </a>
      </div>
    </article>
  )
}
