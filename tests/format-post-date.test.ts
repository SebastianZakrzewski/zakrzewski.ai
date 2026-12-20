import { describe, expect, it } from 'vitest'
import { formatPostDate } from '../src/features/articles/format-post-date.ts'

describe('formatPostDate', () => {
  it('formatuje datę publikacji po polsku', () => {
    expect(formatPostDate('2026-12-18')).toBe('18 grudnia 2026')
  })

  it('odrzuca niepoprawny zapis daty', () => {
    expect(() => formatPostDate('18.12.2026')).toThrow(RangeError)
  })
})
