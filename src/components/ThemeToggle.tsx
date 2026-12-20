'use client'

import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import styles from './SiteHeader.module.css'

export function ThemeToggle() {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark')
  }, [])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    if (next) document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
  }

  return (
    <button
      className={styles.iconButton}
      type="button"
      aria-label={dark ? 'Włącz tryb jasny' : 'Włącz tryb ciemny'}
      onClick={toggleTheme}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  )
}
