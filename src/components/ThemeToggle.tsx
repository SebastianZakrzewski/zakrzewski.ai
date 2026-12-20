'use client'

import { useEffect, useState } from 'react'
import { readDocumentTheme, setTheme, type ThemePreference } from '../features/theme/theme'
import { Icon } from './Icon'
import styles from './SiteHeader.module.css'

export function ThemeToggle() {
  const [theme, setThemeState] = useState<ThemePreference>('light')

  useEffect(() => {
    setThemeState(readDocumentTheme())
  }, [])

  function toggleTheme() {
    const next: ThemePreference = readDocumentTheme() === 'dark' ? 'light' : 'dark'
    setThemeState(next)
    setTheme(next)
  }

  const dark = theme === 'dark'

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
