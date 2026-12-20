/**
 * Wspólna normalizacja frazy i pól indeksu: małe litery, NFD, bez znaków łączących, ł→l, spacje.
 */
export function normalizeSearchText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ł', 'l')
    .replace(/\s+/g, ' ')
}
