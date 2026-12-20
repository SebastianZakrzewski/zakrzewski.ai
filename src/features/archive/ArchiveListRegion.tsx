'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { PostCard } from '@/features/content/to-card.ts'
import { ArchiveActiveFilters } from './ArchiveActiveFilters.tsx'
import { ArchiveListing } from './ArchiveListing.tsx'
import { ArchiveReturnCoordinator } from './ArchiveReturnCoordinator.tsx'
import { ArchiveSkeleton } from './ArchiveSkeleton.tsx'
import {
  archiveListPhase,
  isArchiveServerPayloadSettled,
  shouldApplyArchiveListResponse,
} from './archive-list-phase.ts'
import { archiveStatusText } from './archive-status-text.ts'
import { parseVisibleGridParam, splitArchiveSections } from './archive-layout.ts'
import { parseArchiveFilterParams } from './parse-archive-filters.ts'
import { archiveListFilterKey, fetchArchiveList } from './fetch-archive-list.ts'
import { initialArchiveDisplayCards, writeArchiveListSession } from './archive-list-session.ts'
import archiveStyles from './archive.module.css'

type ArchiveListRegionProps = {
  serverCards: PostCard[]
  catalogTotal: number
  categoryParam: string
  formatParam: string
}

function readSearchParam(searchParams: ReturnType<typeof useSearchParams>, key: string): string {
  return searchParams.get(key) ?? ''
}

function ArchiveListRegionPanel({
  serverCards,
  catalogTotal,
  categoryParam: serverCategoryParam,
  formatParam: serverFormatParam,
}: ArchiveListRegionProps) {
  const searchParams = useSearchParams()
  const categoryParam = readSearchParam(searchParams, 'kategoria')
  const formatParam = readSearchParam(searchParams, 'format')
  const visibleParam = readSearchParam(searchParams, 'widoczne')

  const { category, format, hasActiveFilters } = parseArchiveFilterParams(
    categoryParam,
    formatParam,
  )
  const filterKey = archiveListFilterKey(categoryParam, formatParam)
  const serverFilterKey = archiveListFilterKey(serverCategoryParam, serverFormatParam)
  const serverPayloadSettled = isArchiveServerPayloadSettled(serverFilterKey, filterKey)

  const [displayCards, setDisplayCards] = useState(() =>
    initialArchiveDisplayCards(filterKey, serverCards),
  )
  const [catalogCount, setCatalogCount] = useState(catalogTotal)
  const [fetching, setFetching] = useState(false)
  const [fetchError, setFetchError] = useState(false)
  const [announceSuccess, setAnnounceSuccess] = useState(false)
  const [hasClientPayload, setHasClientPayload] = useState(serverPayloadSettled)

  const requestId = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const displayCountRef = useRef(displayCards.length)
  const settledFilterKey = useRef(serverPayloadSettled ? filterKey : '')
  const skipMountFetch = useRef(serverPayloadSettled)
  const pendingErrorRetry = useRef(false)
  const [retryGeneration, setRetryGeneration] = useState(0)

  displayCountRef.current = displayCards.length

  const sections = splitArchiveSections(displayCards, hasActiveFilters)
  const gridTotal = sections.gridCards.length
  const visibleGridCount = parseVisibleGridParam(visibleParam, gridTotal)

  const awaitingFirstPayload = displayCards.length === 0 && !hasClientPayload && catalogCount > 0

  const phase = archiveListPhase({
    fetching,
    hasDisplayedCards: displayCards.length > 0,
    hasError: fetchError,
    awaitingFirstPayload,
  })

  const statusText = archiveStatusText({
    phase,
    matchCount: displayCards.length,
    announceSuccess,
  })

  useEffect(() => {
    if (catalogCount === 0) return

    if (skipMountFetch.current) {
      skipMountFetch.current = false
      settledFilterKey.current = filterKey
      setHasClientPayload(true)
      writeArchiveListSession({
        filterKey,
        cards: serverCards,
        catalogTotal,
      })
      return
    }

    if (filterKey === settledFilterKey.current && !fetchError) {
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    const rid = ++requestId.current
    const requestKey = filterKey

    setFetchError(false)
    setFetching(true)
    setAnnounceSuccess(false)

    void (async () => {
      try {
        const payload = await fetchArchiveList(categoryParam, formatParam, controller.signal)
        if (
          !shouldApplyArchiveListResponse({
            requestId: rid,
            activeRequestId: requestId.current,
            requestFilterKey: requestKey,
            activeFilterKey: archiveListFilterKey(
              readSearchParam(searchParams, 'kategoria'),
              readSearchParam(searchParams, 'format'),
            ),
          })
        ) {
          return
        }
        setDisplayCards(payload.cards)
        setCatalogCount(payload.catalogTotal)
        writeArchiveListSession({
          filterKey: requestKey,
          cards: payload.cards,
          catalogTotal: payload.catalogTotal,
        })
        setHasClientPayload(true)
        setFetching(false)
        settledFilterKey.current = requestKey
        if (pendingErrorRetry.current) {
          pendingErrorRetry.current = false
          setAnnounceSuccess(true)
        }
      } catch {
        if (controller.signal.aborted) {
          if (rid === requestId.current) {
            setFetching(false)
          }
          return
        }
        if (
          !shouldApplyArchiveListResponse({
            requestId: rid,
            activeRequestId: requestId.current,
            requestFilterKey: requestKey,
            activeFilterKey: archiveListFilterKey(
              readSearchParam(searchParams, 'kategoria'),
              readSearchParam(searchParams, 'format'),
            ),
          })
        ) {
          return
        }
        setFetchError(true)
        setFetching(false)
        if (displayCountRef.current === 0) {
          setHasClientPayload(false)
        }
      }
    })()

    return () => {
      if (rid === requestId.current) {
        controller.abort()
      }
    }
  }, [filterKey, categoryParam, formatParam, catalogCount, searchParams, retryGeneration])

  useEffect(() => {
    if (!announceSuccess) return
    const timer = window.setTimeout(() => setAnnounceSuccess(false), 1500)
    return () => window.clearTimeout(timer)
  }, [announceSuccess])

  function handleRetry(): void {
    pendingErrorRetry.current = true
    settledFilterKey.current = ''
    setFetchError(false)
    setRetryGeneration((value) => value + 1)
  }

  if (catalogCount === 0) {
    return (
      <p className={archiveStyles.empty} data-testid="archive-catalog-empty">
        Brak publikacji w bieżącym katalogu.
      </p>
    )
  }

  const showSkeleton = phase === 'initialLoad'
  const showListing = displayCards.length > 0 && phase !== 'initialLoad'
  const showFilteredEmpty =
    !fetching && !fetchError && hasClientPayload && displayCards.length === 0 && hasActiveFilters
  const showBlockingError = fetchError && displayCards.length === 0
  const showInlineError = fetchError && displayCards.length > 0
  const resultsBusy = fetching && displayCards.length > 0

  return (
    <div data-testid="archive-list-region" data-phase={phase}>
      {hasActiveFilters ? (
        <ArchiveActiveFilters
          category={category}
          format={format}
          matchCount={displayCards.length}
        />
      ) : null}

      <div
        className={archiveStyles.statusRegion}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="archive-status"
      >
        {statusText}
      </div>

      {showBlockingError || showInlineError ? (
        <div className={archiveStyles.alert} role="alert" data-testid="archive-error">
          <p>Nie udało się pobrać publikacji.</p>
          <div className={archiveStyles.alertActions}>
            <button
              type="button"
              className={archiveStyles.retryButton}
              data-testid="archive-retry"
              disabled={fetching}
              onClick={handleRetry}
            >
              Spróbuj ponownie
            </button>
          </div>
        </div>
      ) : null}

      <div aria-busy={resultsBusy ? 'true' : undefined} data-testid="archive-results">
        {showSkeleton ? <ArchiveSkeleton /> : null}
        {showListing ? (
          <ArchiveReturnCoordinator
            categoryParam={categoryParam}
            formatParam={formatParam}
            visibleGridCount={visibleGridCount}
            gridTotal={gridTotal}
            gridSlugs={sections.gridCards.map((card) => card.slug)}
            visibleParam={visibleParam}
          >
            <ArchiveListing
              cards={displayCards}
              categoryParam={categoryParam}
              formatParam={formatParam}
              visibleGridCount={visibleGridCount}
            />
          </ArchiveReturnCoordinator>
        ) : null}
        {showFilteredEmpty ? (
          <p className={archiveStyles.empty} data-testid="archive-filtered-empty">
            Brak publikacji dla tych filtrów.
          </p>
        ) : null}
      </div>
    </div>
  )
}

export function ArchiveListRegion(props: ArchiveListRegionProps) {
  return (
    <Suspense fallback={<p className={archiveStyles.statusRegion}>Ładowanie listy…</p>}>
      <ArchiveListRegionPanel {...props} />
    </Suspense>
  )
}
