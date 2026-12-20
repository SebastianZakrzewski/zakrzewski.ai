import { AuthorPortrait } from '../components/AuthorPortrait'
import Intro from './intro.mdx'
import styles from './page.module.css'

export default function Home() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.name}>Sebastian Zakrzewski</p>
          <Intro />
        </div>
        <AuthorPortrait testId="hero-portrait" className={styles.heroPortrait} />
      </section>
      <footer>Sebastian Zakrzewski</footer>
    </main>
  )
}
