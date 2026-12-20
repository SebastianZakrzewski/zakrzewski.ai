import { ArchiveFilters } from '../../components/ArchiveFilters'
import styles from '../page-shell.module.css'

export default function ArticlesPage() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilters />
      <p>Archiwum publikacji pojawi się w kolejnych historiach.</p>
      <p>
        Ten akapit zostaje w widoku, aby podczas zmiany motywu sprawdzić zachowanie przewijania oraz
        parametrów adresu listy z aktywnymi filtrami.
      </p>
      <p style={{ marginTop: '120vh' }} data-testid="archive-scroll-anchor">
        Punkt kontrolny przewijania archiwum.
      </p>
    </main>
  )
}
