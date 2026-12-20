import { ArchiveFilters } from '../../components/ArchiveFilters'
import styles from '../page-shell.module.css'

export default function ArticlesPage() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Artykuły</h1>
      <ArchiveFilters />
      <p>Archiwum publikacji pojawi się w kolejnych historiach.</p>
    </main>
  )
}
