import { expect, it } from 'vitest'
import { readingMinutes } from '../src/features/content/reading-time'
it.each([
  [0, 1],
  [1, 1],
  [199, 1],
  [200, 1],
  [201, 2],
  [400, 2],
  [401, 3],
])('czas dla %i słów', (words, minutes) => {
  expect(readingMinutes(words)).toBe(minutes)
})
it.each([-1, 1.1, NaN, Infinity])('odrzuca %s', (words) => {
  expect(() => readingMinutes(words)).toThrow(RangeError)
})
