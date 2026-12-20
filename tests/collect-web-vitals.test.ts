import { describe, expect, it } from 'vitest'
import { computeClsSessionWindowMax } from '../src/features/perf/collect-web-vitals.ts'

describe('US25 · CLS z buforowanego layout-shift', () => {
  it('sumuje przesunięcia w jednej sesji i wybiera maksimum sesji', () => {
    const cls = computeClsSessionWindowMax([
      { value: 0.1, hadRecentInput: false, startTime: 100 },
      { value: 0.05, hadRecentInput: false, startTime: 200 },
      { value: 0.2, hadRecentInput: false, startTime: 2500 },
    ])
    expect(cls).toBeCloseTo(0.2)
  })

  it('pomija przesunięcia po wejściu użytkownika', () => {
    const cls = computeClsSessionWindowMax([
      { value: 0.4, hadRecentInput: true, startTime: 100 },
      { value: 0.1, hadRecentInput: false, startTime: 150 },
    ])
    expect(cls).toBeCloseTo(0.1)
  })
})
