import type { Metadata } from 'next'
import Link from 'next/link'
import styles from './not-found.module.css'

export const metadata: Metadata = {
  title: 'Nie znaleziono strony',
}

function NotFoundArt() {
  return (
    <div className={styles.art} aria-hidden="true" data-testid="not-found-art">
      <svg viewBox="0 0 200 160" role="presentation">
        <path
          d="M28 120 L88 52 L104 68 L72 112 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M60 132 C80 92 120 72 168 44"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <rect
          x="120"
          y="88"
          width="48"
          height="48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M120 108 H168 M132 88 V136 M156 88 V136" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </div>
  )
}

export default function NotFound() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <div className={styles.layout}>
        <div className={styles.copy}>
          <p className={styles.code}>404</p>
          <h1>Nie znaleziono strony</h1>
          <div className={styles.actions}>
            <Link className={styles.primaryButton} href="/">
              Wróć na stronę główną
            </Link>
            <Link className={styles.secondaryLink} href="/artykuly">
              Przeglądaj artykuły
            </Link>
          </div>
        </div>
        <NotFoundArt />
      </div>
    </main>
  )
}
