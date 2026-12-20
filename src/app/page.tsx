import type { Metadata } from 'next'
import { HomeHeroActions } from '@/features/home/HomeHeroActions.tsx'
import { HomeLatestPosts } from '@/features/home/HomeLatestPosts.tsx'
import { AUTHOR_DISPLAY_NAME } from '@/features/seo/author.ts'
import { defaultRobots } from '@/features/seo/indexing.ts'
import { absoluteOpenGraphImage, twitterCardFromOpenGraph } from '@/features/seo/share-metadata.ts'
import { AuthorPortrait } from '../components/AuthorPortrait'
import Intro from './intro.mdx'
import styles from './page.module.css'

const description = 'Zrozumieć AI. Zrozumieć przyszłość.'

const openGraph: NonNullable<Metadata['openGraph']> = {
  title: 'zakrzewski.ai',
  description,
  url: '/',
  type: 'website',
  images: [
    {
      url: absoluteOpenGraphImage('/images/sebastian-portrait.svg'),
      alt: `Portret ${AUTHOR_DISPLAY_NAME}`,
    },
  ],
}

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  description,
  robots: defaultRobots(),
  openGraph,
  twitter: twitterCardFromOpenGraph(openGraph),
}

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
