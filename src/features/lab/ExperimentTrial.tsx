import type { ReactNode } from 'react'
import styles from './experiment-plan.module.css'

const TRIAL_ORDER = { A: 0, B: 1 } as const

type ExperimentTrialVariant = keyof typeof TRIAL_ORDER

type ExperimentTrialProps = {
  variant: ExperimentTrialVariant
  children: ReactNode
}

export function ExperimentTrial({ variant, children }: ExperimentTrialProps) {
  return (
    <section
      className={styles.trial}
      data-testid={`experiment-trial-${variant}`}
      data-trial-order={String(TRIAL_ORDER[variant])}
    >
      <h3 className={styles.trialLabel}>Próba {variant}</h3>
      <div className={styles.trialBody}>{children}</div>
    </section>
  )
}

export function ExperimentTrialGroup({ children }: { children: ReactNode }) {
  return (
    <div className={styles.trials} data-testid="experiment-trials">
      {children}
    </div>
  )
}
