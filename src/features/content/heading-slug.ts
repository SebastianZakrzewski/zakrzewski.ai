export function slugifyHeadingText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ł/gi, 'l')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function assignHeadingIds(
  entries: Array<{ level: 2 | 3; text: string }>,
): Array<{ level: 2 | 3; text: string; id: string }> {
  const used = new Map<string, number>()
  return entries.map((entry) => {
    const base = slugifyHeadingText(entry.text) || 'sekcja'
    const seen = used.get(base) ?? 0
    used.set(base, seen + 1)
    const id = seen === 0 ? base : `${base}-${seen + 1}`
    return { ...entry, id }
  })
}
