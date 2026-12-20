'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react'
import { postHref } from '../content/post-href.ts'
import type { SearchIndexPayload } from '../content/search-index.ts'
import { fetchSearchIndex } from './fetch-search-index.ts'
import { handleSpotlightTabKey } from './spotlight-focus-trap.ts'
import { spotlightOptionId } from './spotlight-option-id.ts'
import { searchIndexRecords, type SearchIndexHit } from './query-search-index.ts'
import styles from './Spotlight.module.css'

const FORMAT_LABELS: Record<string, string> = {
  explainer: 'Wyjaśnienie',
  experiment: 'Eksperyment',
  analysis: 'Analiza',
  guide: 'Poradnik',
  essay: 'Esej',
}

export type SpotlightProps = {
  open: boolean
  onClose: () => void
  searchIndexPath: string
  catalogOrder: string[]
  triggerRef: RefObject<HTMLButtonElement | null>
}

type LoadState = 'idle' | 'loading' | 'ready' | 'error'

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
  const [query, setQuery] = useState('')
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [payload, setPayload] = useState<SearchIndexPayload | null>(null)
  const [hits, setHits] = useState<SearchIndexHit[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const scrollSnapshot = useRef({ x: 0, y: 0 })
  const loadRequestId = useRef(0)

  const applyQuery = useCallback(
    (indexPayload: SearchIndexPayload, phrase: string) => {
      setHits(searchIndexRecords(indexPayload.records, phrase, catalogOrder))
      setActiveIndex(0)
    },
    [catalogOrder],
  )

  const loadIndex = useCallback(async (): Promise<SearchIndexPayload | null> => {
    const requestId = ++loadRequestId.current
    setLoadState('loading')
    try {
      const nextPayload = await fetchSearchIndex(searchIndexPath)
      if (requestId !== loadRequestId.current) return null
      setPayload(nextPayload)
      setLoadState('ready')
      return nextPayload
    } catch {
      if (requestId !== loadRequestId.current) return null
      setLoadState('error')
      setPayload(null)
      setHits([])
      return null
    }
  }, [searchIndexPath])

  const handleClose = useCallback(() => {
    onClose()
    window.scrollTo(scrollSnapshot.current.x, scrollSnapshot.current.y)
    const trigger = triggerRef.current
    if (trigger) {
      queueMicrotask(() => trigger.focus())
    }
  }, [onClose, triggerRef])

  const navigateToActiveHit = useCallback(() => {
    const hit = hits[activeIndex]
    if (!hit) return
    onClose()
    void router.push(postHref(hit.slug))
  }, [activeIndex, hits, onClose, router])

  useEffect(() => {
    if (!open) {
      setLoadState('idle')
      return
    }
    scrollSnapshot.current = { x: window.scrollX, y: window.scrollY }
    void loadIndex()
    queueMicrotask(() => inputRef.current?.focus())
  }, [loadIndex, open])

  useEffect(() => {
    if (!open || loadState !== 'ready' || !payload) return
    applyQuery(payload, query)
  }, [applyQuery, loadState, open, payload, query])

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
  const showSuggestions = loadState === 'ready' && !trimmed
  const statusText =
    loadState === 'loading'
      ? 'Ładowanie publikacji…'
      : loadState === 'error'
        ? ''
        : showSuggestions
          ? 'Proponowane lektury'
          : trimmed
            ? `${hits.length} wyników`
            : ''

  const activeHit = hits[activeIndex]
  const activeDescendantId =
    activeHit && loadState === 'ready' && hits.length > 0
      ? spotlightOptionId(listboxId, activeHit.slug)
      : undefined

  return (
    <div className={styles.backdrop} onClick={handleClose}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="spotlight-dialog"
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

        {loadState === 'error' ? (
          <div className={styles.alert} role="alert" data-testid="spotlight-error">
            <p>Nie udało się pobrać publikacji.</p>
            <div className={styles.alertActions}>
              <button
                className={styles.linkButton}
                type="button"
                onClick={() => {
                  void loadIndex().then((loaded) => {
                    if (loaded) applyQuery(loaded, query)
                  })
                }}
              >
                Spróbuj ponownie
              </button>
              <Link className={styles.linkButton} href="/artykuly" onClick={handleClose}>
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
          aria-busy={loadState === 'loading' ? 'true' : undefined}
        >
          {showSuggestions ? (
            <li role="presentation">
              <p className={styles.sectionTitle}>Proponowane lektury</p>
            </li>
          ) : null}
          {loadState === 'ready' && trimmed && hits.length === 0 ? (
            <li role="presentation">
              <p>Brak wyników. Spróbuj innego hasła lub sprawdź pisownię.</p>
            </li>
          ) : null}
          {hits.map((hit, index) => {
            const optionId = spotlightOptionId(listboxId, hit.slug)
            return (
              <li
                key={hit.slug}
                id={optionId}
                role="option"
                aria-selected={index === activeIndex}
                className={styles.resultRow}
                data-slug={hit.slug}
                data-active={index === activeIndex ? 'true' : undefined}
              >
                <Link
                  className={styles.resultLink}
                  href={postHref(hit.slug)}
                  tabIndex={-1}
                  onClick={() => onClose()}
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
