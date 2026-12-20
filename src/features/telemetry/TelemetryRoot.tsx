'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, type RefObject } from 'react'
import { onCLS, onINP, onLCP, type Metric } from 'web-vitals'
import { deviceClassFromWindow } from './device-class.ts'
import { pageTypeFromPathname } from './page-type.ts'
import {
  createArticleViewId,
  createPendingRelated,
  isPrimaryUnmodifiedClick,
  readArticleViewId,
  setPendingRelated,
  setReadAlsoSpaHandoff,
} from './related-attribution.ts'
import { trackTelemetryEvent } from './send-beacon.ts'

function roundClsValue(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

export function telemetryBaseContext(pathname: string) {
  return {
    pageType: pageTypeFromPathname(pathname),
    deviceType: deviceClassFromWindow(),
  }
}

function webVitalScalar(metric: Metric): number | null {
  if (metric.name === 'CLS') return roundClsValue(metric.value)
  if (metric.name === 'INP') {
    const rounded = Math.ceil(metric.value)
    return rounded > 0 ? rounded : null
  }
  return Math.round(metric.value)
}

function reportWebVital(metric: Metric, pathnameRef: RefObject<string>): void {
  if (metric.name !== 'LCP' && metric.name !== 'CLS' && metric.name !== 'INP') return

  const value = webVitalScalar(metric)
  if (value === null) return

  trackTelemetryEvent('web_vital', {
    ...telemetryBaseContext(pathnameRef.current),
    metric: metric.name,
    value,
  })
}

export function TelemetryRoot() {
  const pathname = usePathname() ?? '/'
  const pathnameRef = useRef(pathname)
  pathnameRef.current = pathname
  const vitalsBound = useRef(false)

  useEffect(() => {
    if (vitalsBound.current) return
    vitalsBound.current = true
    const onReport = (metric: Metric) => reportWebVital(metric, pathnameRef)
    const reportOpts = { reportAllChanges: true } as const
    onLCP(onReport)
    onCLS(onReport, reportOpts)
    onINP(onReport, reportOpts)
  }, [])

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      const anchor = target.closest('a')
      if (!anchor) return

      const contact = anchor.getAttribute('data-telemetry-contact')
      if (contact === 'email') {
        trackTelemetryEvent('contact_click', {
          ...telemetryBaseContext(pathnameRef.current),
          channel: 'email',
        })
        return
      }

      const author = anchor.getAttribute('data-telemetry-author')
      if (author === 'from-article') {
        trackTelemetryEvent('author_open', {
          ...telemetryBaseContext(pathnameRef.current),
        })
        return
      }

      const readSource = anchor.getAttribute('data-telemetry-read-also-source')
      const readTarget = anchor.getAttribute('data-telemetry-read-also-target')
      if (!readSource || !readTarget || !isPrimaryUnmodifiedClick(event)) return

      const viewId = readArticleViewId(readSource) ?? createArticleViewId()
      setPendingRelated(createPendingRelated(viewId, readSource, readTarget))
      setReadAlsoSpaHandoff(readSource, readTarget)
    }

    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return null
}
