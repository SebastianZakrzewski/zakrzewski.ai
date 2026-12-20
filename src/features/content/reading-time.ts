const WORDS_PER_MINUTE = 200
export function readingMinutes(wordCount: number): number {
  if (!Number.isSafeInteger(wordCount) || wordCount < 0) {
    throw new RangeError('Nieprawidłowa liczba słów')
  }
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))
}
