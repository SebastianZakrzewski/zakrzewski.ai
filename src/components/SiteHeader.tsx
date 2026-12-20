import Link from 'next/link'
import { SiteNav } from './SiteNav'
import styles from './SiteHeader.module.css'

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#tresc">
        Przejdź do treści
      </a>
      <div className={styles.bar}>
        <Link className={styles.logo} href="/">
          zakrzewski<span>.ai</span>
        </Link>
        <SiteNav />
      </div>
    </header>
  )
}
