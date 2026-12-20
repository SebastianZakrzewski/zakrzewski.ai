import type { Metadata } from 'next'
import { AuthorPortrait } from '../../components/AuthorPortrait'
import { AUTHOR_DISPLAY_NAME } from '@/features/seo/author.ts'
import { defaultRobots } from '@/features/seo/indexing.ts'
import { JsonLd } from '@/features/seo/json-ld.tsx'
import { profilePageJsonLd } from '@/features/seo/profile-json-ld.ts'
import { absoluteOpenGraphImage, twitterCardFromOpenGraph } from '@/features/seo/share-metadata.ts'
import styles from './about.module.css'

const description =
  'Sebastian Zakrzewski pisze o sztucznej inteligencji, technologii i ich wpływie na biznes.'

const openGraph: NonNullable<Metadata['openGraph']> = {
  title: `${AUTHOR_DISPLAY_NAME} · O mnie`,
  description,
  url: '/o-mnie',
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
  alternates: { canonical: '/o-mnie' },
  robots: defaultRobots(),
  openGraph,
  twitter: twitterCardFromOpenGraph(openGraph),
}

export default function AboutPage() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <JsonLd data={profilePageJsonLd()} />
      <h1>O mnie</h1>
      <p>Biogram pojawi się w kolejnych historiach.</p>
      <AuthorPortrait testId="about-portrait" className={styles.portrait} />
      <h2 id="kontakt" tabIndex={-1} className={styles.contactHeading}>
        Kontakt
      </h2>
      <p>Szczegóły kontaktu pojawią się wraz z pełnym biogramem.</p>
    </main>
  )
}
