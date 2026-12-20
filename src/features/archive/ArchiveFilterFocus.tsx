'use client'

import { useEffect } from 'react'
import { stashArchiveFilterFocus, takeArchiveFilterFocus } from './archive-filter-focus.ts'

type ArchiveFilterFocusProps = {
  filterKey: string
  categorySelectId: string
  formatSelectId: string
}

export function ArchiveFilterFocus({
  filterKey,
  categorySelectId,
  formatSelectId,
}: ArchiveFilterFocusProps) {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const focusTarget = target
        .closest('[data-archive-filter-focus]')
        ?.getAttribute('data-archive-filter-focus')
      if (focusTarget === 'kategoria' || focusTarget === 'format') {
        stashArchiveFilterFocus(focusTarget)
      }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  useEffect(() => {
    const stored = takeArchiveFilterFocus()
    if (!stored) return
    const node = document.getElementById(stored === 'kategoria' ? categorySelectId : formatSelectId)
    if (node instanceof HTMLElement) node.focus()
  }, [filterKey, categorySelectId, formatSelectId])

  return null
}
