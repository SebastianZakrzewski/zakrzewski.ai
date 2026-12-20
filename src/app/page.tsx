import Intro from './intro.mdx'
import styles from './page.module.css'

export default function Home() {
  return (
    <main id="tresc" className={styles.page}>
      <section>
        <Intro />
      </section>
      <footer>Sebastian Zakrzewski</footer>
    </main>
  )
}
