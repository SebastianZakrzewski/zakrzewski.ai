'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef } from 'react'
import { parseArchiveFilterParams } from './parse-archive-filters.ts'
import {
  buildRestoreArchiveHref,
  clearArchiveReturnSnapshot,
  readArchiveReturnSnapshot,
  resolveRestoreVisibleGridCount,
  snapshotMatchesList,
  writeArchiveReturnSnapshot,
  type ArchiveReturnSnapshot,
} from './archive-return-state.ts'

type UseArchiveReturnOptions = {
  categoryParam: string
  formatParam: string
  visibleGridCount: number
  gridTotal: number
  gridSlugs: readonly string[]
  visibleParam: string
}

function focusCardBySlug(slug: string): boolean {
  const card = document.querySelector<HTMLElement>(
    `[data-testid="article-card"][data-slug="${CSS.escape(slug)}"]`,
  )
  if (!card) return false
  card.scrollIntoView({ block: 'start', inline: 'nearest' })
  card.focus({ preventScroll: true })
  return document.activeElement === card
}

export function useArchiveReturn(options: UseArchiveReturnOptions) {
  const router = useRouter()
  const restoreGeneration = useRef(0)
  const lastFocusedSlug = useRef<string | null>(null)
  const { category, format } = parseArchiveFilterParams(options.categoryParam, options.formatParam)

  const saveReturnSnapshot = useCallback(
    (returnSlug: string, visibleGridCount: number) => {
      const snapshot: ArchiveReturnSnapshot = {
        categoryParam: options.categoryParam,
        formatParam: options.formatParam,
        category,
        format,
        visibleGridCount,
        returnSlug,
      }
      writeArchiveReturnSnapshot(snapshot)
    },
    [category, format, options.categoryParam, options.formatParam],
  )

  const runRestore = useCallback(() => {
    const generation = (restoreGeneration.current += 1)
    const snapshot = readArchiveReturnSnapshot()
    if (!snapshot || !snapshotMatchesList(snapshot, options.categoryParam, options.formatParam)) {
      return
    }

    const targetVisible = resolveRestoreVisibleGridCount({
      visibleParam: options.visibleParam,
      gridTotal: options.gridTotal,
      snapshot,
      gridSlugs: options.gridSlugs,
    })

    if (targetVisible > options.visibleGridCount) {
      const href = buildRestoreArchiveHref(category, format, targetVisible, options.gridTotal)
      router.replace(href, { scroll: false })
      return
    }

    const tryFocus = (attempt = 0) => {
      if (generation !== restoreGeneration.current) return
      if (focusCardBySlug(snapshot.returnSlug)) {
        lastFocusedSlug.current = snapshot.returnSlug
        clearArchiveReturnSnapshot()
        return
      }
      if (attempt < 12) {
        window.requestAnimationFrame(() => {
          tryFocus(attempt + 1)
        })
      }
    }

    tryFocus()
  }, [
    category,
    format,
    options.categoryParam,
    options.formatParam,
    options.gridSlugs,
    options.gridTotal,
    options.visibleGridCount,
    options.visibleParam,
    router,
  ])

  useEffect(() => {
    runRestore()
  }, [runRestore])

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) runRestore()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [runRestore])

  useEffect(() => {
    const onResize = () => {
      const snapshot = readArchiveReturnSnapshot()
      if (!snapshot || !snapshotMatchesList(snapshot, options.categoryParam, options.formatParam)) {
        return
      }
      if (lastFocusedSlug.current === snapshot.returnSlug) {
        focusCardBySlug(snapshot.returnSlug)
        return
      }
      const active = document.activeElement
      if (
        active instanceof HTMLElement &&
        active.matches('[data-testid="article-card"]') &&
        active.getAttribute('data-slug') === snapshot.returnSlug
      ) {
        active.scrollIntoView({ block: 'start', inline: 'nearest' })
        return
      }
      runRestore()
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [options.categoryParam, options.formatParam, runRestore])

  return { saveReturnSnapshot }
}
