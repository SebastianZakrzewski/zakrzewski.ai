import Link from 'next/link'
import { AUTHOR_DISPLAY_NAME } from '@/features/seo/author.ts'
import { BackToTop } from './BackToTop'
import { FOOTER_ON_SITE, FOOTER_TAGLINE, FOOTER_WEB_LINKS } from './footer-links'
import { Icon } from './Icon'
import styles from './SiteFooter.module.css'

const year = new Date().getFullYear()

export function SiteFooter() {
  return (
    <footer className={styles.footer} data-testid="site-footer">
      <div className={styles.inner}>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <Link className={styles.logo} href="/" aria-label="Strona główna">
              zakrzewski<span>.ai</span>
            </Link>
            <p className={styles.tagline}>{FOOTER_TAGLINE}</p>
          </div>
          <div className={styles.linkGroups}>
            <div>
              <p className={styles.groupTitle}>Na stronie</p>
              <ul className={styles.groupList}>
                {FOOTER_ON_SITE.map((item) => (
                  <li key={item.href}>
                    <Link className={styles.footerLink} href={item.href}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className={styles.groupTitle}>W sieci</p>
              <ul className={styles.groupList}>
                {FOOTER_WEB_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      className={styles.footerLink}
                      href={item.href}
                      {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {item.label}
                      {item.external ? (
                        <Icon name="external" size="small" />
                      ) : item.icon ? (
                        <Icon name={item.icon} size="small" />
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className={styles.metaBar}>
          <p className={styles.copyright}>
            {year} · {AUTHOR_DISPLAY_NAME}
          </p>
          <Link className={styles.privacyLink} href="/polityka-prywatnosci">
            Polityka prywatności
          </Link>
          <BackToTop />
        </div>
      </div>
    </footer>
  )
}
