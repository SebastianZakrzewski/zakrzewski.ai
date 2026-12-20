'use client'

import type { ReactNode } from 'react'
import { useArchiveReturn } from './use-archive-return.ts'

type ArchiveReturnCoordinatorProps = {
  categoryParam: string
  formatParam: string
  visibleGridCount: number
  gridTotal: number
  gridSlugs: readonly string[]
  visibleParam: string
  children: ReactNode
}

export function ArchiveReturnCoordinator({
  categoryParam,
  formatParam,
  visibleGridCount,
  gridTotal,
  gridSlugs,
  visibleParam,
  children,
}: ArchiveReturnCoordinatorProps) {
  const { saveReturnSnapshot } = useArchiveReturn({
    categoryParam,
    formatParam,
    visibleGridCount,
    gridTotal,
    gridSlugs,
    visibleParam,
  })

  return (
    <div
      data-testid="archive-return-root"
      onClickCapture={(event) => {
        const target = event.target
        if (!(target instanceof Element)) return
        const card = target.closest('[data-testid="article-card"]')
        if (!card || !(card instanceof HTMLElement)) return
        const slug = card.getAttribute('data-slug')
        if (!slug) return
        const listing = card.closest('[data-testid="archive-listing"]')
        const visibleRaw = listing?.getAttribute('data-archive-visible-grid')
        const parsed = visibleRaw ? Number.parseInt(visibleRaw, 10) : visibleGridCount
        const gridVisible = Number.isFinite(parsed) && parsed > 0 ? parsed : visibleGridCount
        saveReturnSnapshot(slug, gridVisible)
      }}
    >
      {children}
    </div>
  )
}
