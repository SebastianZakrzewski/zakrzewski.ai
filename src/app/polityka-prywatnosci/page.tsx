import type { Metadata } from 'next'
import { defaultRobots } from '@/features/seo/indexing.ts'
import { PrivacyToc } from '@/features/privacy/PrivacyToc.tsx'
import { PRIVACY_SECTIONS } from '@/features/privacy/privacy-sections.ts'
import styles from '@/features/privacy/privacy.module.css'

export const metadata: Metadata = {
  title: 'Polityka prywatności',
  description:
    'Informacje o przetwarzaniu danych, hostingu, kanał RSS i funkcjach serwisu zakrzewski.ai.',
  alternates: { canonical: '/polityka-prywatnosci' },
  robots: defaultRobots(),
}

export default function PrivacyPolicyPage() {
  return (
    <main id="tresc" tabIndex={-1} className={styles.page}>
      <h1>Polityka prywatności</h1>
      <p className={styles.lead}>
        Poniższy dokument opisuje sposób działania wersji technicznej serwisu oraz zasady
        przetwarzania danych zgodnie z aktualnie włączonymi usługami.
      </p>
      <div className={styles.layout}>
        <PrivacyToc sections={PRIVACY_SECTIONS} />
        <div className={styles.content}>
          {PRIVACY_SECTIONS.map((section, index) => (
            <section key={section.id} aria-labelledby={section.id} className={styles.section}>
              <h2 id={section.id} tabIndex={-1} className={styles.sectionHeading}>
                {index + 1}. {section.title}
              </h2>
              <div className={styles.sectionBody}>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
