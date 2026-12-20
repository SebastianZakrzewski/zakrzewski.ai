import { describe, expect, it } from 'vitest'
import {
  archiveListPhase,
  isArchiveServerPayloadSettled,
  shouldApplyArchiveListResponse,
} from '../src/features/archive/archive-list-phase.ts'
import { archiveStatusText } from '../src/features/archive/archive-status-text.ts'
import { parseArchiveListPayload } from '../src/features/archive/archive-list-payload.ts'
import type { PostCard } from '../src/features/content/to-card.ts'
import {
  initialArchiveDisplayCards,
  resetArchiveListSession,
  writeArchiveListSession,
} from '../src/features/archive/archive-list-session.ts'

describe('US12 · Pusta lista i odświeżanie', () => {
  it('AC12-B: archiveListPhase rozróżnia pierwsze ładowanie i odświeżanie', () => {
    expect(
      archiveListPhase({
        fetching: true,
        hasDisplayedCards: false,
        hasError: false,
        awaitingFirstPayload: true,
      }),
    ).toBe('initialLoad')
    expect(
      archiveListPhase({
        fetching: true,
        hasDisplayedCards: true,
        hasError: false,
        awaitingFirstPayload: false,
      }),
    ).toBe('refreshing')
    expect(
      archiveListPhase({
        fetching: false,
        hasDisplayedCards: true,
        hasError: false,
        awaitingFirstPayload: false,
      }),
    ).toBe('ready')
    expect(
      archiveListPhase({
        fetching: false,
        hasDisplayedCards: false,
        hasError: true,
        awaitingFirstPayload: true,
      }),
    ).toBe('error')
  })

  it('SSR: isArchiveServerPayloadSettled obejmuje pustą listę przy zgodnych filtrach', () => {
    expect(isArchiveServerPayloadSettled('business|experiment', 'business|experiment')).toBe(true)
    expect(isArchiveServerPayloadSettled('ai|', 'business|experiment')).toBe(false)
  })

  it('AC12-B: shouldApplyArchiveListResponse odrzuca starszą odpowiedź i inny filtr', () => {
    expect(
      shouldApplyArchiveListResponse({
        requestId: 1,
        activeRequestId: 2,
        requestFilterKey: 'ai|experiment',
        activeFilterKey: 'ai|experiment',
      }),
    ).toBe(false)
    expect(
      shouldApplyArchiveListResponse({
        requestId: 2,
        activeRequestId: 2,
        requestFilterKey: 'ai|explainer',
        activeFilterKey: 'ai|experiment',
      }),
    ).toBe(false)
    expect(
      shouldApplyArchiveListResponse({
        requestId: 2,
        activeRequestId: 2,
        requestFilterKey: 'ai|experiment',
        activeFilterKey: 'ai|experiment',
      }),
    ).toBe(true)
  })

  it('AC12-N: archiveStatusText ogłasza sukces po ponowieniu', () => {
    expect(
      archiveStatusText({
        phase: 'ready',
        matchCount: 4,
        announceSuccess: true,
      }),
    ).toContain('Lista została zaktualizowana')
    expect(
      archiveStatusText({
        phase: 'ready',
        matchCount: 4,
        announceSuccess: true,
      }),
    ).toContain('4 publikacje')
    expect(
      archiveStatusText({
        phase: 'refreshing',
        matchCount: 2,
        announceSuccess: false,
      }),
    ).toBe('Aktualizuję listę…')
  })

  it('AC12-B: initialArchiveDisplayCards zachowuje poprzednią listę przy zmianie filtra', () => {
    resetArchiveListSession()
    const previous: PostCard[] = [
      {
        slug: 'a',
        title: 'A',
        lead: 'L',
        href: '/artykuly/a',
        minutes: 1,
        category: 'ai',
        format: 'explainer',
        coverUrl: '/posts/a/x.webp',
        coverAlt: 'Alt',
      },
    ]
    writeArchiveListSession({
      filterKey: 'ai|',
      cards: previous,
      catalogTotal: 2,
    })
    expect(initialArchiveDisplayCards('business|experiment', [])).toEqual(previous)
    resetArchiveListSession()
  })

  it('AC12-P: parseArchiveListPayload waliduje kształt odpowiedzi', () => {
    expect(() => parseArchiveListPayload({ version: 2, cards: [], catalogTotal: 0 })).toThrow()
    expect(
      parseArchiveListPayload({
        version: 1,
        catalogTotal: 1,
        cards: [{ slug: 'a', title: 'A' }],
      }).catalogTotal,
    ).toBe(1)
  })
})
