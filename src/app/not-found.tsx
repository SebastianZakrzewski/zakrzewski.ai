import Link from 'next/link'
import styles from './page-shell.module.css'

export default function NotFound() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Nie znaleziono strony</h1>
      <p>
        <Link href="/">Wróć na stronę główną</Link>
        {' · '}
        <Link href="/artykuly">Przeglądaj artykuły</Link>
      </p>
    </main>
  )
}
