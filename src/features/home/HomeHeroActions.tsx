import Link from 'next/link'
import styles from './HomeHeroActions.module.css'

export function HomeHeroActions() {
  return (
    <div className={styles.actions} data-testid="hero-actions">
      <Link className={styles.primary} href="/artykuly" data-testid="hero-cta-articles">
        Czytaj artykuły
      </Link>
      <Link className={styles.secondary} href="/o-mnie" data-testid="hero-cta-about">
        O mnie
      </Link>
    </div>
  )
}
