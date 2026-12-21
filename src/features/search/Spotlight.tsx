'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react'
import { postHref } from '../content/post-href.ts'
import type { SearchIndexPayload } from '../content/search-index.ts'
import { fetchSearchIndex } from './fetch-search-index.ts'
import { handleSpotlightTabKey } from './spotlight-focus-trap.ts'
import { shouldApplySpotlightIndexResponse, spotlightIndexPhase } from './spotlight-index-phase.ts'
import { spotlightOptionId } from './spotlight-option-id.ts'
import { spotlightStatusText } from './spotlight-status-text.ts'
import { trackTelemetryEvent } from '../telemetry/send-beacon.ts'
import { telemetryBaseContext } from '../telemetry/TelemetryRoot.tsx'
import { searchIndexRecords, type SearchIndexHit } from './query-search-index.ts'
import styles from './Spotlight.module.css'

const FORMAT_LABELS: Record<string, string> = {
  explainer: 'Wyjaśnienie',
  experiment: 'Eksperyment',
  analysis: 'Analiza',
  guide: 'Poradnik',
  essay: 'Esej',
}

const SKELETON_ROW_COUNT = 4

export type SpotlightProps = {
  open: boolean
  onClose: () => void
  searchIndexPath: string
  catalogOrder: string[]
  triggerRef: RefObject<HTMLButtonElement | null>
}

export function Spotlight({
  open,
  onClose,
  searchIndexPath,
  catalogOrder,
  triggerRef,
}: SpotlightProps) {
  const router = useRouter()
  const titleId = useId()
  const listboxId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const openRef = useRef(open)
  const queryRef = useRef('')
  const [query, setQuery] = useState('')
  const [fetching, setFetching] = useState(false)
  const [indexError, setIndexError] = useState(false)
  const [payload, setPayload] = useState<SearchIndexPayload | null>(null)
  const [hits, setHits] = useState<SearchIndexHit[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const scrollSnapshot = useRef({ x: 0, y: 0 })
  const loadRequestId = useRef(0)
  const pendingNoHitsReport = useRef(false)

  const emitSearchOutcome = useCallback((outcome: 'select' | 'no_hits', hitCount: number) => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/'
    trackTelemetryEvent('search_outcome', {
      ...telemetryBaseContext(pathname),
      outcome,
      hitCount,
    })
  }, [])

  const phase = spotlightIndexPhase({
    open,
    fetching,
    hasPayload: payload !== null,
    hasError: indexError,
  })

  const applyQuery = useCallback(
    (indexPayload: SearchIndexPayload, phrase: string) => {
      setHits(searchIndexRecords(indexPayload.records, phrase, catalogOrder))
      setActiveIndex(0)
    },
    [catalogOrder],
  )

  const loadIndex = useCallback(async (): Promise<SearchIndexPayload | null> => {
    const requestId = ++loadRequestId.current
    setIndexError(false)
    setFetching(true)
    try {
      const nextPayload = await fetchSearchIndex(searchIndexPath)
      if (
        !shouldApplySpotlightIndexResponse({
          requestId,
          activeRequestId: loadRequestId.current,
          panelOpen: openRef.current,
        })
      ) {
        return null
      }
      setPayload(nextPayload)
      setIndexError(false)
      setFetching(false)
      return nextPayload
    } catch {
      if (
        !shouldApplySpotlightIndexResponse({
          requestId,
          activeRequestId: loadRequestId.current,
          panelOpen: openRef.current,
        })
      ) {
        return null
      }
      setIndexError(true)
      setFetching(false)
      setPayload((current) => {
        if (current === null) {
          setHits([])
        }
        return current
      })
      return null
    }
  }, [searchIndexPath])

  const handleClose = useCallback(() => {
    if (pendingNoHitsReport.current) {
      pendingNoHitsReport.current = false
      emitSearchOutcome('no_hits', 0)
    }
    loadRequestId.current += 1
    const restoreScroll = scrollSnapshot.current
    onClose()
    const trigger = triggerRef.current
    const restore = () => window.scrollTo(restoreScroll.x, restoreScroll.y)
    if (trigger) {
      queueMicrotask(() => {
        trigger.focus({ preventScroll: true })
        restore()
      })
    } else {
      requestAnimationFrame(restore)
    }
  }, [emitSearchOutcome, onClose, triggerRef])

  const clearQuery = useCallback(() => {
    setQuery('')
    queueMicrotask(() => inputRef.current?.focus())
  }, [])

  const handleIndexRetry = useCallback(() => {
    void loadIndex().then((loaded) => {
      if (!loaded) return
      applyQuery(loaded, queryRef.current)
      queueMicrotask(() => inputRef.current?.focus())
    })
  }, [applyQuery, loadIndex])

  const navigateToActiveHit = useCallback(() => {
    const hit = hits[activeIndex]
    if (!hit) return
    pendingNoHitsReport.current = false
    emitSearchOutcome('select', hits.length)
    onClose()
    void router.push(postHref(hit.slug))
  }, [activeIndex, emitSearchOutcome, hits, onClose, router])

  openRef.current = open
  queryRef.current = query

  useEffect(() => {
    if (!open) {
      setFetching(false)
      return
    }
    scrollSnapshot.current = { x: window.scrollX, y: window.scrollY }
    void loadIndex()
    queueMicrotask(() => inputRef.current?.focus())
  }, [loadIndex, open])

  useEffect(() => {
    if (!open || phase !== 'ready' || !payload) return
    applyQuery(payload, query)
  }, [applyQuery, open, payload, phase, query])

  useEffect(() => {
    const trimmed = query.trim()
    pendingNoHitsReport.current = phase === 'ready' && trimmed.length > 0 && hits.length === 0
  }, [hits.length, phase, query])

  useEffect(() => {
    setActiveIndex((index) => {
      if (hits.length === 0) return 0
      return Math.min(Math.max(index, 0), hits.length - 1)
    })
  }, [hits])

  useEffect(() => {
    if (!open || hits.length === 0) return
    const hit = hits[activeIndex]
    if (!hit) return
    document
      .getElementById(spotlightOptionId(listboxId, hit.slug))
      ?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, hits, listboxId, open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      const dialog = dialogRef.current
      if (!dialog) return

      if (event.key === 'Tab') {
        handleSpotlightTabKey(event, dialog)
        return
      }

      if (event.key === 'Escape') {
        event.preventDefault()
        handleClose()
        return
      }

      if (event.key === 'Enter' && event.target === inputRef.current) {
        event.preventDefault()
        if (hits.length > 0) {
          navigateToActiveHit()
        }
        return
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((index) => Math.min(index + 1, Math.max(0, hits.length - 1)))
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((index) => Math.max(index - 1, 0))
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [handleClose, hits, hits.length, navigateToActiveHit, open])

  function formatLabel(key: string): string {
    return FORMAT_LABELS[key] ?? key
  }

  if (!open) return null

  const trimmed = query.trim()
  const showSuggestions = phase === 'ready' && !trimmed
  const showInitialSkeleton = phase === 'initialLoad'
  const showRefreshing = phase === 'refreshing'
  const showIndexError = indexError
  const statusText = spotlightStatusText({
    phase,
    trimmedQuery: trimmed,
    hitCount: hits.length,
    showSuggestions,
  })

  const activeHit = hits[activeIndex]
  const activeDescendantId =
    activeHit && phase === 'ready' && hits.length > 0
      ? spotlightOptionId(listboxId, activeHit.slug)
      : undefined

  const resultsBusy = phase === 'initialLoad' || phase === 'refreshing'

  return (
    <div className={styles.backdrop} onClick={handleClose}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="spotlight-dialog"
        data-phase={phase}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.headerRow}>
          <label className={styles.searchField}>
            <span id={titleId}>Szukaj w publikacjach</span>
            <input
              ref={inputRef}
              className={styles.searchInput}
              type="search"
              name="spotlight-query"
              role="combobox"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls={listboxId}
              aria-activedescendant={activeDescendantId}
              placeholder="Szukaj w publikacjach…"
              autoComplete="off"
              spellCheck={false}
              data-testid="spotlight-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button
            className={styles.closeButton}
            type="button"
            data-testid="spotlight-close"
            onClick={handleClose}
          >
            Zamknij
          </button>
        </div>

        <div className={styles.statusRegion} aria-live="polite" aria-atomic="true">
          {statusText}
        </div>

        {showIndexError ? (
          <div className={styles.alert} role="alert" data-testid="spotlight-error">
            <p>Nie udało się pobrać publikacji.</p>
            <div className={styles.alertActions}>
              <button
                className={styles.linkButton}
                type="button"
                data-testid="spotlight-retry"
                disabled={fetching}
                onClick={handleIndexRetry}
              >
                Spróbuj ponownie
              </button>
              <Link
                className={styles.linkButton}
                href="/artykuly"
                data-testid="spotlight-archive-link"
                onClick={handleClose}
              >
                Przejdź do archiwum
              </Link>
            </div>
          </div>
        ) : null}

        <ul
          id={listboxId}
          className={styles.resultsPanel}
          data-testid="spotlight-results"
          role="listbox"
          aria-label="Wyniki wyszukiwania"
          aria-busy={resultsBusy ? 'true' : undefined}
        >
          {showSuggestions ? (
            <li role="presentation">
              <p className={styles.sectionTitle}>Proponowane lektury</p>
            </li>
          ) : null}

          {showInitialSkeleton ? (
            <li role="presentation" aria-hidden="true" data-testid="spotlight-skeleton">
              {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                <div key={index} className={styles.skeletonRow}>
                  <span className={styles.skeletonThumb} />
                  <span className={styles.skeletonTextBlock}>
                    <span className={styles.skeletonLine} />
                    <span className={styles.skeletonLineShort} />
                  </span>
                </div>
              ))}
            </li>
          ) : null}

          {phase === 'ready' && trimmed && hits.length === 0 ? (
            <li role="presentation" data-testid="spotlight-empty">
              <p>Brak wyników. Spróbuj innego hasła lub sprawdź pisownię.</p>
              <div className={styles.emptyActions}>
                <button
                  className={styles.linkButton}
                  type="button"
                  data-testid="spotlight-clear-query"
                  onClick={clearQuery}
                >
                  Wyczyść frazę
                </button>
                <Link
                  className={styles.linkButton}
                  href="/artykuly"
                  data-testid="spotlight-empty-archive-link"
                  onClick={handleClose}
                >
                  Przejdź do archiwum
                </Link>
              </div>
            </li>
          ) : null}

          {(showRefreshing || phase === 'ready') &&
            hits.map((hit, index) => {
              const optionId = spotlightOptionId(listboxId, hit.slug)
              return (
                <li
                  key={hit.slug}
                  id={optionId}
                  role="option"
                  aria-selected={index === activeIndex ? 'true' : 'false'}
                  className={styles.resultRow}
                  data-slug={hit.slug}
                  data-active={index === activeIndex ? 'true' : undefined}
                >
                  <Link
                    className={styles.resultLink}
                    href={postHref(hit.slug)}
                    tabIndex={-1}
                    onClick={() => {
                      pendingNoHitsReport.current = false
                      emitSearchOutcome('select', hits.length)
                      onClose()
                    }}
                  >
                    {hit.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className={styles.resultThumb} src={hit.cover} alt="" />
                    ) : (
                      <span className={styles.resultThumb} aria-hidden="true" />
                    )}
                    <span>
                      <span>{hit.title}</span>
                      <span className={styles.resultMeta}>
                        {formatLabel(hit.label)} · {hit.minutes} min
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
        </ul>
      </div>
    </div>
  )
}
