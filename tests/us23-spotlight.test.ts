import { describe, expect, it } from 'vitest'
import {
  shouldApplySpotlightIndexResponse,
  spotlightIndexPhase,
} from '../src/features/search/spotlight-index-phase.ts'
import { spotlightStatusText } from '../src/features/search/spotlight-status-text.ts'

describe('US23 · Brak wyniku i awaria', () => {
  it('AC23-B: spotlightIndexPhase rozróżnia pierwsze ładowanie i odświeżanie', () => {
    expect(
      spotlightIndexPhase({ open: true, fetching: true, hasPayload: false, hasError: false }),
    ).toBe('initialLoad')
    expect(
      spotlightIndexPhase({ open: true, fetching: true, hasPayload: true, hasError: false }),
    ).toBe('refreshing')
    expect(
      spotlightIndexPhase({ open: true, fetching: false, hasPayload: true, hasError: false }),
    ).toBe('ready')
    expect(
      spotlightIndexPhase({ open: true, fetching: false, hasPayload: false, hasError: true }),
    ).toBe('error')
  })

  it('AC23-B: shouldApplySpotlightIndexResponse odrzuca starszą odpowiedź i zamknięty panel', () => {
    expect(
      shouldApplySpotlightIndexResponse({
        requestId: 1,
        activeRequestId: 2,
        panelOpen: true,
      }),
    ).toBe(false)
    expect(
      shouldApplySpotlightIndexResponse({
        requestId: 2,
        activeRequestId: 2,
        panelOpen: false,
      }),
    ).toBe(false)
    expect(
      shouldApplySpotlightIndexResponse({
        requestId: 2,
        activeRequestId: 2,
        panelOpen: true,
      }),
    ).toBe(true)
  })

  it('AC23-N: spotlightStatusText ogłasza liczbę wyników po sukcesie', () => {
    expect(
      spotlightStatusText({
        phase: 'ready',
        trimmedQuery: 'ai',
        hitCount: 3,
        showSuggestions: false,
      }),
    ).toBe('3 wyników')
    expect(
      spotlightStatusText({
        phase: 'error',
        trimmedQuery: 'ai',
        hitCount: 0,
        showSuggestions: false,
      }),
    ).toBe('')
    expect(
      spotlightStatusText({
        phase: 'refreshing',
        trimmedQuery: 'ai',
        hitCount: 2,
        showSuggestions: false,
      }),
    ).toBe('Aktualizuję listę…')
  })

  it('AC23-P: spotlightStatusText proponuje lektury przy pustym polu', () => {
    expect(
      spotlightStatusText({
        phase: 'ready',
        trimmedQuery: '',
        hitCount: 0,
        showSuggestions: true,
      }),
    ).toBe('Proponowane lektury')
  })
})
