import { describe, expect, it } from 'vitest'
import {
  parseThemePreference,
  themeBootstrapScript,
  THEME_STORAGE_KEY,
} from '../src/features/theme/theme'

describe('theme preferences', () => {
  it('akceptuje light i dark', () => {
    expect(parseThemePreference('light')).toBe('light')
    expect(parseThemePreference('dark')).toBe('dark')
  })

  it('odrzuca nieznane wartości', () => {
    expect(parseThemePreference('sepia')).toBeNull()
    expect(parseThemePreference('')).toBeNull()
  })

  it('bootstrap używa tego samego klucza i obsługuje dark', () => {
    expect(themeBootstrapScript).toContain(THEME_STORAGE_KEY)
    expect(themeBootstrapScript).toContain('dataset.theme="dark"')
    expect(themeBootstrapScript).toContain('catch')
  })
})
