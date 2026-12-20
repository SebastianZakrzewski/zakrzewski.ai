import styles from '../../page-shell.module.css'

export default function SampleArticlePage() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Przykładowy wpis</h1>
      <p>
        Syntetyczna strona artykułu do sprawdzenia nawigacji. Menu mobilne przesuwa tę treść w dół,
        a wybór pozycji zamyka panel i otwiera wskazany widok.
      </p>
    </main>
  )
}
