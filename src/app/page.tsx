import { AuthorPortrait } from '../components/AuthorPortrait'
import { HomeHeroActions } from '@/features/home/HomeHeroActions.tsx'
import { HomeLatestPosts } from '@/features/home/HomeLatestPosts.tsx'
import Intro from './intro.mdx'
import styles from './page.module.css'

export default function Home() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.name}>Sebastian Zakrzewski</p>
          <Intro />
          <HomeHeroActions />
        </div>
        <AuthorPortrait testId="hero-portrait" className={styles.heroPortrait} />
      </section>
      <HomeLatestPosts />
      <footer>Sebastian Zakrzewski</footer>
    </main>
  )
}
