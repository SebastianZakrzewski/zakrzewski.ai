const STORAGE_KEY = 'zakrzewski.archive-filter-focus'

export type ArchiveFilterFocusTarget = 'kategoria' | 'format'

export function stashArchiveFilterFocus(target: ArchiveFilterFocusTarget): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, target)
  } catch {
    // Prywatny tryb / blokada storage — pomijamy fokus programowy.
  }
}

export function takeArchiveFilterFocus(): ArchiveFilterFocusTarget | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    if (value === 'kategoria' || value === 'format') return value
    return null
  } catch {
    return null
  }
}
