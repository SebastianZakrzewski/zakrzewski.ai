import type { ExperimentResults } from '../content/post-schema.ts'
import styles from './article.module.css'

type ArticleExperimentNarrativeProps = {
  experiment: ExperimentResults
}

export function ArticleExperimentNarrative({ experiment }: ArticleExperimentNarrativeProps) {
  return (
    <section
      className={styles.experimentNarrative}
      aria-labelledby="experiment-narrative-heading"
      data-testid="article-experiment-narrative"
    >
      <h2 id="experiment-narrative-heading" className={styles.experimentNarrativeHeading}>
        Podsumowanie wyników
      </h2>
      <div className={styles.experimentNarrativeGrid}>
        <div>
          <h3>Obserwacje</h3>
          <p data-testid="article-experiment-observations">{experiment.observations}</p>
        </div>
        <div>
          <h3>Ograniczenia</h3>
          <p data-testid="article-experiment-limitations">{experiment.limitations}</p>
        </div>
        <div>
          <h3>Wnioski</h3>
          <p data-testid="article-experiment-conclusions">{experiment.conclusions}</p>
        </div>
      </div>
    </section>
  )
}
