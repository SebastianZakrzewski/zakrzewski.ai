import styles from './ExperimentComparison.module.css'

type ExperimentComparisonProps = {
  expected: string
  observed: string
  expectedLabel?: string
  observedLabel?: string
}

export function ExperimentComparison({
  expected,
  observed,
  expectedLabel = 'Oczekiwania',
  observedLabel = 'Obserwacje',
}: ExperimentComparisonProps) {
  return (
    <div
      className={styles.comparison}
      data-testid="experiment-comparison"
      role="group"
      aria-label="Porównanie oczekiwań i obserwacji"
    >
      <div className={styles.column}>
        <p className={styles.label}>{expectedLabel}</p>
        <p className={styles.value} data-testid="experiment-expected">
          {expected}
        </p>
      </div>
      <div className={styles.divider} aria-hidden="true" />
      <div className={styles.column}>
        <p className={styles.label}>{observedLabel}</p>
        <p className={styles.value} data-testid="experiment-observed">
          {observed}
        </p>
      </div>
    </div>
  )
}
