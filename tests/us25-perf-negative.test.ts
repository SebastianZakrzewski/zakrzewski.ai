import { describe, expect, it } from 'vitest'
import {
  emptyTransferBreakdown,
  evaluateEntryTransferBudget,
  N11_WORKING_BUDGETS_KIB,
} from '../src/features/perf/n11-budgets.ts'
import {
  evaluateN10BeforeSpotlight,
  evaluateSpotlightIndexBudgetKiB,
  isSearchIndexRequestUrl,
} from '../src/features/perf/n10-spotlight-index.ts'
import { median } from '../src/features/perf/median.ts'

describe('US25 · AC25-N (negatywne warunki osobno)', () => {
  it('N10: wczesne pobranie indeksu jest wykrywane niezależnie od budżetu transferu', () => {
    expect(isSearchIndexRequestUrl('http://127.0.0.1:3198/search/index.abc123.json')).toBe(true)
    expect(isSearchIndexRequestUrl('http://127.0.0.1:3198/artykuly')).toBe(false)

    const compliant = evaluateN10BeforeSpotlight([
      { url: 'http://127.0.0.1:3198/_next/static/chunks/main.js', transferSize: 120_000 },
    ])
    expect(compliant.ok).toBe(true)

    const earlyIndex = evaluateN10BeforeSpotlight([
      { url: 'http://127.0.0.1:3198/search/index.deadbeefcafe.json', transferSize: 4_096 },
    ])
    expect(earlyIndex.ok).toBe(false)
    if (!earlyIndex.ok) {
      expect(earlyIndex.indexRequestCountBeforeOpen).toBe(1)
      expect(earlyIndex.indexBytesBeforeOpen).toBeGreaterThan(0)
    }
  })

  it('N11: przekroczenie budżetu JS jest wykrywane bez mieszania z N10', () => {
    const breakdown = emptyTransferBreakdown()
    breakdown.javascript = N11_WORKING_BUDGETS_KIB.javascript + 12.5
    const violations = evaluateEntryTransferBudget(breakdown, 'desktop')
    expect(violations.some((item) => item.bucket === 'javascript')).toBe(true)
    expect(violations.every((item) => item.bucket !== 'totalEntry')).toBe(true)

    const noJsViolation = evaluateEntryTransferBudget(emptyTransferBreakdown(), 'mobile')
    expect(noJsViolation).toHaveLength(0)
  })

  it('kalibracja N11: indeks Spotlight po otwarciu ma osobny limit 150 KiB', () => {
    const under = evaluateSpotlightIndexBudgetKiB(120 * 1024)
    expect(under.ok).toBe(true)
    const over = evaluateSpotlightIndexBudgetKiB(180 * 1024)
    expect(over.ok).toBe(false)
  })

  it('mediana z trzech prób zimnych wejść (AC25-P)', () => {
    expect(median([2200, 1900, 2100])).toBe(2100)
    expect(median([0.02, 0.01, 0.03])).toBeCloseTo(0.02)
  })
})
