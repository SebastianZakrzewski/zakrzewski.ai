import Link from 'next/link'
import { authorProfile, footerContactLinks } from './author-profile.ts'
import styles from './site-footer.module.css'

export function SiteFooter() {
  const networkLinks = footerContactLinks()
  const year = new Date().getUTCFullYear()

  return (
    <footer className={styles.footer} data-testid="site-footer">
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Link className={styles.logo} href="/">
            zakrzewski<span>.ai</span>
          </Link>
          <p className={styles.tagline}>Zrozumieć AI. Zrozumieć przyszłość.</p>
        </div>
        {networkLinks.length > 0 ? (
          <nav className={styles.network} aria-label="W sieci">
            <p className={styles.groupTitle}>W sieci</p>
            <ul className={styles.linkList}>
              {networkLinks.map((link) => (
                <li key={link.href + link.label}>
                  <Link className={styles.footerLink} href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
      <div className={styles.legal}>
        <p>
          © {year} {authorProfile.name}
        </p>
      </div>
    </footer>
  )
}
