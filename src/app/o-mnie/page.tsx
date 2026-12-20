import { AuthorPortrait } from '../../components/AuthorPortrait'
import styles from './about.module.css'

export default function AboutPage() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>O mnie</h1>
      <p>Biogram pojawi się w kolejnych historiach.</p>
      <AuthorPortrait testId="about-portrait" className={styles.portrait} />
    </main>
  )
}
