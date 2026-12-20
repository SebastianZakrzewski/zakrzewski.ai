'use client'

import { useEffect, useRef, type ReactNode } from 'react'

type ArticleTocEnhancementProps = {
  children: ReactNode
}

export function ArticleTocEnhancement({ children }: ArticleTocEnhancementProps) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof HTMLAnchorElement)) return
      if (!target.matches('[data-testid="article-toc-link"]')) return

      const id = target.getAttribute('data-heading-id') ?? target.hash.slice(1)
      if (!id) return

      const details = root.querySelector('details')
      if (details?.open) details.open = false

      const heading = document.getElementById(id)
      if (!heading) return

      event.preventDefault()
      window.history.pushState(null, '', `#${id}`)
      heading.focus({ preventScroll: true })
      heading.scrollIntoView({ block: 'start' })
    }

    root.addEventListener('click', onClick)
    return () => root.removeEventListener('click', onClick)
  }, [])

  return <div ref={rootRef}>{children}</div>
}
