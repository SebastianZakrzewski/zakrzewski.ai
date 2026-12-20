import type { Metadata } from 'next'
import { AboutSections } from '@/features/about/AboutSections.tsx'
import { SiteFooter } from '@/features/about/SiteFooter.tsx'
import { authorProfile } from '@/features/about/author-profile.ts'
import { AUTHOR_DISPLAY_NAME } from '@/features/seo/author.ts'
import { defaultRobots } from '@/features/seo/indexing.ts'
import { JsonLd } from '@/features/seo/json-ld.tsx'
import { profilePageJsonLd } from '@/features/seo/profile-json-ld.ts'
import { absoluteOpenGraphImage, twitterCardFromOpenGraph } from '@/features/seo/share-metadata.ts'
import styles from './about.module.css'

const description = authorProfile.tagline

const openGraph: NonNullable<Metadata['openGraph']> = {
  title: `${AUTHOR_DISPLAY_NAME} · O mnie`,
  description,
  url: authorProfile.aboutPath,
  type: 'profile',
  images: [
    {
      url: absoluteOpenGraphImage('/images/sebastian-portrait.svg'),
      alt: `Portret ${AUTHOR_DISPLAY_NAME}`,
    },
  ],
}

export const metadata: Metadata = {
  title: 'O mnie',
  description,
  alternates: { canonical: authorProfile.aboutPath },
  robots: defaultRobots(),
  openGraph,
  twitter: twitterCardFromOpenGraph(openGraph),
}

export default function AboutPage() {
  return (
    <>
      <main id="tresc" tabIndex={-1} className={styles.page}>
        <JsonLd data={profilePageJsonLd()} />
        <AboutSections />
      </main>
      <SiteFooter />
    </>
  )
}
