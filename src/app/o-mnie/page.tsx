import type { Metadata } from 'next'
import { AboutSections } from '@/features/about/AboutSections.tsx'
import { SiteFooter } from '@/features/about/SiteFooter.tsx'
import { authorProfile } from '@/features/about/author-profile.ts'
import styles from './about.module.css'

export const metadata: Metadata = {
  title: `O mnie · ${authorProfile.name}`,
  description: authorProfile.tagline,
  alternates: { canonical: authorProfile.aboutPath },
}

export default function AboutPage() {
  return (
    <>
      <main id="tresc" tabIndex={-1} className={styles.page}>
        <AboutSections />
      </main>
      <SiteFooter />
    </>
  )
}
