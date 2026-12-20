'use client'

import { Icon } from './Icon'
import styles from './SiteFooter.module.css'

export function BackToTop() {
  return (
    <a
      href="#tresc"
      className={styles.backToTop}
      onClick={(event) => {
        event.preventDefault()
        const main = document.getElementById('tresc')
        window.scrollTo({ top: 0, behavior: 'auto' })
        main?.focus({ preventScroll: true })
      }}
    >
      <Icon name="top" size="small" />
      Wróć na górę
    </a>
  )
}
