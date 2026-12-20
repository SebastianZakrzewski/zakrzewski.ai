import { z } from 'zod'

export const THEME_STORAGE_KEY = 'zakrzewski-theme'

const themePreferenceSchema = z.enum(['light', 'dark'])

export type ThemePreference = z.infer<typeof themePreferenceSchema>

export function parseThemePreference(value: string | null): ThemePreference | null {
  if (value === null) return null
  const parsed = themePreferenceSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export function applyTheme(preference: ThemePreference): void {
  if (preference === 'dark') document.documentElement.dataset.theme = 'dark'
  else delete document.documentElement.dataset.theme
}

export function readDocumentTheme(): ThemePreference {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function readStoredTheme(): ThemePreference | null {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return null
  }
}

export function writeStoredTheme(preference: ThemePreference): void {
  localStorage.setItem(THEME_STORAGE_KEY, preference)
}

export function setTheme(preference: ThemePreference, { persist = true } = {}): void {
  const scrollX = window.scrollX
  const scrollY = window.scrollY
  applyTheme(preference)
  if (persist) {
    try {
      writeStoredTheme(preference)
    } catch {
      // Niedostępna pamięć lokalna — zachowaj wybór tylko w bieżącym widoku.
    }
  }
  const restoreScroll = () => window.scrollTo(scrollX, scrollY)
  restoreScroll()
  requestAnimationFrame(() => {
    restoreScroll()
    requestAnimationFrame(restoreScroll)
  })
}

export const themeBootstrapScript = `;(function(){try{var v=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(v==="dark")document.documentElement.dataset.theme="dark";}catch(e){}})();`
