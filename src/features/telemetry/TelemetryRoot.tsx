'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, type RefObject } from 'react'
import { onCLS, onINP, onLCP, type Metric } from 'web-vitals'
import { deviceClassFromWindow } from './device-class.ts'
import { pageTypeFromPathname } from './page-type.ts'
import { createArticleViewId, readArticleViewId, setPendingRelated } from './related-attribution.ts'
import { trackTelemetryEvent } from './send-beacon.ts'

type TelemetryRootProps = {
  releaseId: string
}

function releaseProps(releaseId: string): Record<string, string> {
  return releaseId ? { releaseId } : {}
}

export function telemetryBaseContext(pathname: string, releaseId: string) {
  return {
    pageType: pageTypeFromPathname(pathname),
    deviceType: deviceClassFromWindow(),
    ...releaseProps(releaseId),
  }
}

function reportWebVital(metric: Metric, pathnameRef: RefObject<string>, releaseId: string): void {
  if (metric.name !== 'LCP' && metric.name !== 'CLS' && metric.name !== 'INP') return
  if (metric.name === 'INP' && metric.entries.length === 0) return

  const pathname = pathnameRef.current
  trackTelemetryEvent('web_vital', {
    ...telemetryBaseContext(pathname, releaseId),
    metric: metric.name,
    value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
    rating: metric.rating,
  })
}

export function TelemetryRoot({ releaseId }: TelemetryRootProps) {
  const pathname = usePathname() ?? '/'
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname
  const vitalsBound = useRef(false)

  useEffect(() => {
    if (vitalsBound.current) return
    vitalsBound.current = true
    const onReport = (metric: Metric) => reportWebVital(metric, pathnameRef, releaseId)
    onLCP(onReport)
    onCLS(onReport)
    onINP(onReport)
  }, [releaseId])

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      const anchor = target.closest('a')
      if (!anchor) return

      const contact = anchor.getAttribute('data-telemetry-contact')
      if (contact === 'email') {
        trackTelemetryEvent('contact_click', {
          ...telemetryBaseContext(pathnameRef.current, releaseId),
          channel: 'email',
        })
        return
      }

      const author = anchor.getAttribute('data-telemetry-author')
      if (author === 'from-article') {
        trackTelemetryEvent('author_open', {
          ...telemetryBaseContext(pathnameRef.current, releaseId),
        })
        return
      }

      const readSource = anchor.getAttribute('data-telemetry-read-also-source')
      const readTarget = anchor.getAttribute('data-telemetry-read-also-target')
      if (readSource && readTarget) {
        const viewId = readArticleViewId(readSource) ?? createArticleViewId()
        setPendingRelated({
          viewId,
          sourceSlug: readSource,
          targetSlug: readTarget,
        })
      }
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [releaseId])

  return null
}
