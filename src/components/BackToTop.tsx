'use client'

import { Icon } from './Icon'
import styles from './SiteFooter.module.css'

export function BackToTop() {
  return (
    <button
      type="button"
      className={styles.backToTop}
      onClick={() => {
        const main = document.getElementById('tresc')
        window.scrollTo({ top: 0, behavior: 'auto' })
        main?.focus({ preventScroll: true })
      }}
    >
      <Icon name="top" size="small" />
      Wróć na górę
    </button>
  )
}
