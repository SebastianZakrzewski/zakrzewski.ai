import Link from 'next/link'
import { searchIndexPublicPath } from '../features/content/generated/content-build.ts'
import { listPublicPostSlugs } from '../features/content/public-posts.server.ts'
import { SiteNav } from './SiteNav'
import styles from './SiteHeader.module.css'

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#tresc">
        Przejdź do treści
      </a>
      <div className={styles.bar} data-testid="site-header-bar">
        <Link className={styles.logo} href="/">
          zakrzewski<span>.ai</span>
        </Link>
        <SiteNav searchIndexPath={searchIndexPublicPath} catalogOrder={listPublicPostSlugs()} />
      </div>
    </header>
  )
}
