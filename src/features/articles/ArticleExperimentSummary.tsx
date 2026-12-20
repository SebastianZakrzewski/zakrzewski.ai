import type { ExperimentMetadata, ExperimentResults } from '../content/post-schema.ts'
import { formatPostDate } from './format-post-date.ts'
import styles from './article.module.css'

type ArticleExperimentSummaryProps = {
  experiment: ExperimentMetadata
}

function isResults(experiment: ExperimentMetadata): experiment is ExperimentResults {
  return experiment.stage === 'results'
}

export function ArticleExperimentSummary({ experiment }: ArticleExperimentSummaryProps) {
  if (!isResults(experiment)) return null

  return (
    <div className={styles.experimentIntro} data-testid="article-experiment-intro">
      <dl className={styles.experimentResultsMeta} data-testid="article-experiment-results-meta">
        <div>
          <dt>Data wyników</dt>
          <dd data-testid="article-experiment-results-date">
            {formatPostDate(experiment.resultsDate)}
          </dd>
        </div>
        <div>
          <dt>Model</dt>
          <dd data-testid="article-experiment-model">{experiment.modelVersion}</dd>
        </div>
        <div>
          <dt>Narzędzia</dt>
          <dd data-testid="article-experiment-tools">{experiment.tools.join(', ')}</dd>
        </div>
        <div>
          <dt>Liczba prób</dt>
          <dd data-testid="article-experiment-trials">{experiment.trialCount}</dd>
        </div>
        <div className={styles.experimentPromptBlock}>
          <dt>Polecenie</dt>
          <dd data-testid="article-experiment-prompt">{experiment.prompt}</dd>
        </div>
      </dl>
    </div>
  )
}
