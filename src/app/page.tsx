import Intro from './intro.mdx'
import styles from './page.module.css'

export default function Home() {
  return (
    <main className={styles.page}>
      <header>
        zakrzewski<span>.ai</span>
      </header>
      <section>
        <Intro />
      </section>
      <footer>Sebastian Zakrzewski</footer>
    </main>
  )
}
