import { describe, expect, it, vi } from 'vitest'
import {
  aggregateSecondReadFromEvents,
  computeSecondReadRate,
} from '../src/features/telemetry/second-read-rate.ts'
import {
  consumeConfirmedRelatedOpen,
  createArticleViewId,
  createPendingRelated,
  setPendingRelated,
  setReadAlsoSpaHandoff,
  wasRelatedOpenSent,
} from '../src/features/telemetry/related-attribution.ts'
import { telemetryBatchSchema } from '../src/features/telemetry/telemetry-schema.ts'

describe('AC26-P · wskaźnik drugiej lektury 2/4 (50%)', () => {
  it('liczy 50% dla czterech odsłon z rekomendacjami i dwóch potwierdzonych przejść', () => {
    const result = computeSecondReadRate({
      measurableViewsWithRecommendations: 4,
      confirmedRelatedOpens: 2,
    })
    expect(result.numerator).toBe(2)
    expect(result.denominator).toBe(4)
    expect(result.rate).toBe(0.5)
    expect(result.reportLabel).toBe('50%')
  })

  it('agreguje zdarzenia view_post i related_open', () => {
    const events = [
      { name: 'view_post', props: { hasRecommendations: true } },
      { name: 'view_post', props: { hasRecommendations: true } },
      { name: 'view_post', props: { hasRecommendations: true } },
      { name: 'view_post', props: { hasRecommendations: true } },
      { name: 'related_open' },
      { name: 'related_open' },
      { name: 'view_post', props: { hasRecommendations: false } },
    ]
    const result = aggregateSecondReadFromEvents(events)
    expect(result.numerator).toBe(2)
    expect(result.denominator).toBe(4)
    expect(result.rate).toBe(0.5)
  })
})

describe('AC26-B · brzeg wskaźnika i mianownik', () => {
  it('dla jednej odsłony z jednym przejściem i odsłony bez rekomendacji daje 1/1', () => {
    const events = [
      { name: 'view_post', props: { hasRecommendations: true } },
      { name: 'related_open' },
    ]
    const result = aggregateSecondReadFromEvents(events)
    expect(result.numerator).toBe(1)
    expect(result.denominator).toBe(1)
    expect(result.reportLabel).toBe('100%')
  })

  it('przy zerowym mianowniku zwraca brak danych, nie NaN ani 0%', () => {
    const result = computeSecondReadRate({
      measurableViewsWithRecommendations: 0,
      confirmedRelatedOpens: 0,
    })
    expect(result.denominator).toBe(0)
    expect(result.rate).toBeNull()
    expect(result.reportLabel).toBe('brak danych')
    expect(Number.isNaN(result.rate as number)).toBe(false)
  })
})

describe('AC26-B · co najwyżej jedno related_open na odsłonę', () => {
  it('drugie potwierdzenie dla tego samego viewId jest odrzucane', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value)
      },
      removeItem: (key: string) => {
        storage.delete(key)
      },
    })

    const viewId = createArticleViewId()
    setPendingRelated(createPendingRelated(viewId, 'alfa', 'beta'))
    setReadAlsoSpaHandoff('alfa', 'beta')
    expect(consumeConfirmedRelatedOpen('beta', { referrer: '' })).toEqual({
      viewId,
      sourceSlug: 'alfa',
      targetSlug: 'beta',
      sourcePath: '/artykuly/alfa',
      expiresAt: expect.any(Number),
    })

    setPendingRelated(createPendingRelated(viewId, 'alfa', 'gamma'))
    setReadAlsoSpaHandoff('alfa', 'gamma')
    expect(consumeConfirmedRelatedOpen('gamma', { referrer: '' })).toBeNull()
    expect(wasRelatedOpenSent(viewId)).toBe(true)

    vi.unstubAllGlobals()
  })
})

describe('AC26-N · ścisła walidacja beaconu (N20)', () => {
  it('odrzuca nieznane pola w props', () => {
    const result = telemetryBatchSchema.safeParse({
      events: [
        {
          name: 'search_outcome',
          props: {
            outcome: 'no_hits',
            hitCount: 0,
            pageType: 'article',
            deviceType: 'desktop',
            query: 'tajne-hasło',
          },
        },
      ],
    })
    expect(result.success).toBe(false)
  })

  it('akceptuje wyłącznie dozwolone pola search_outcome', () => {
    const result = telemetryBatchSchema.parse({
      events: [
        {
          name: 'search_outcome',
          props: {
            outcome: 'no_hits',
            hitCount: 0,
            pageType: 'article',
            deviceType: 'desktop',
          },
        },
      ],
    })
    expect(result.events[0]?.props).toEqual({
      outcome: 'no_hits',
      hitCount: 0,
      pageType: 'article',
      deviceType: 'desktop',
    })
  })

  it('wymaga value > 0 dla INP i >= 0 dla CLS', () => {
    expect(
      telemetryBatchSchema.safeParse({
        events: [
          {
            name: 'web_vital',
            props: {
              metric: 'INP',
              value: 0,
              pageType: 'article',
              deviceType: 'desktop',
            },
          },
        ],
      }).success,
    ).toBe(false)

    const cls = telemetryBatchSchema.parse({
      events: [
        {
          name: 'web_vital',
          props: {
            metric: 'CLS',
            value: 0.0482,
            pageType: 'article',
            deviceType: 'desktop',
          },
        },
      ],
    })
    const clsProps = cls.events[0]
    expect(clsProps?.name).toBe('web_vital')
    if (clsProps?.name === 'web_vital') {
      expect(clsProps.props.value).toBe(0.0482)
    }
  })
})
