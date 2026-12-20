import Link from 'next/link'
import { AuthorPortrait } from '@/components/AuthorPortrait.tsx'
import { authorContactHref, authorProfile, getConfirmedSocialProfiles } from './author-profile.ts'
import { ContactEmail } from './ContactEmail.tsx'
import styles from './about.module.css'

const confirmedSocial = getConfirmedSocialProfiles()

export function AboutSections() {
  const { name, tagline, email, sections } = authorProfile

  return (
    <div className={styles.layout} data-testid="about-page">
      <header className={styles.intro}>
        <div className={styles.introCopy}>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.tagline}>{tagline}</p>
          <p className={styles.contactCta}>
            <Link
              className={styles.textLink}
              href={authorContactHref()}
              data-testid="about-write-link"
            >
              Napisz do mnie
            </Link>
          </p>
        </div>
        <AuthorPortrait testId="about-portrait" className={styles.portrait} />
      </header>

      <section className={styles.section} aria-labelledby="about-history-heading">
        <h2 id="about-history-heading" className={styles.sectionTitle}>
          Moja historia
        </h2>
        <p className={styles.sectionBody}>{sections.history}</p>
      </section>

      <section className={styles.section} aria-labelledby="about-work-heading">
        <h2 id="about-work-heading" className={styles.sectionTitle}>
          Czym się zajmuję
        </h2>
        <p className={styles.sectionBody}>{sections.work}</p>
      </section>

      <section className={styles.section} aria-labelledby="about-building-heading">
        <h2 id="about-building-heading" className={styles.sectionTitle}>
          Co buduję
        </h2>
        <div className={styles.stack}>
          <div data-testid="about-sellgenius">
            <h3 className={styles.subsectionTitle}>{sections.sellGenius.title}</h3>
            <p className={styles.sectionBody}>{sections.sellGenius.body}</p>
          </div>
          <div data-testid="about-settia">
            <h3 className={styles.subsectionTitle}>{sections.settiaAi.title}</h3>
            <p className={styles.sectionBody}>{sections.settiaAi.body}</p>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="about-writing-heading">
        <h2 id="about-writing-heading" className={styles.sectionTitle}>
          Dlaczego piszę
        </h2>
        <p className={styles.sectionBody}>
          {sections.writing}{' '}
          <Link className={styles.textLink} href="/laboratorium">
            Laboratorium
          </Link>
          .
        </p>
      </section>

      <section
        id="kontakt"
        className={styles.section}
        aria-labelledby="about-contact-heading"
        data-testid="about-contact-section"
      >
        <h2 id="about-contact-heading" className={styles.sectionTitle}>
          Kontakt
        </h2>
        <ContactEmail email={email} />
        {confirmedSocial.length > 0 ? (
          <ul className={styles.socialList} data-testid="about-social-links">
            {confirmedSocial.map((profile) => (
              <li key={profile.id}>
                <a className={styles.textLink} href={profile.href}>
                  {profile.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  )
}
