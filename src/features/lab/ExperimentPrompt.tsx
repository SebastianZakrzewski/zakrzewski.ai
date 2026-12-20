import type { ReactNode } from 'react'
import styles from './experiment-plan.module.css'

type ExperimentPromptProps = {
  children: ReactNode
}

export function ExperimentPrompt({ children }: ExperimentPromptProps) {
  return (
    <blockquote className={styles.prompt} data-testid="experiment-prompt">
      {children}
    </blockquote>
  )
}
