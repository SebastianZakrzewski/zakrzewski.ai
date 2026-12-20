'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import {
  consumeConfirmedRelatedOpen,
  createArticleViewId,
  setArticleViewContext,
} from './related-attribution.ts'
import { sendTelemetryEvents, trackTelemetryEvent } from './send-beacon.ts'
import { telemetryBaseContext } from './TelemetryRoot.tsx'

type ArticleTelemetryProps = {
  slug: string
  readAlsoCount: number
}

export function ArticleTelemetry({ slug, readAlsoCount }: ArticleTelemetryProps) {
  const pathname = usePathname() ?? '/'
  const sentViewPostForHistory = useRef<number | null>(null)

  useEffect(() => {
    sentViewPostForHistory.current = null
  }, [slug])

  useEffect(() => {
    const pending = consumeConfirmedRelatedOpen(slug, {
      referrer: typeof document !== 'undefined' ? document.referrer : '',
    })
    if (pending) {
      trackTelemetryEvent('related_open', {
        ...telemetryBaseContext(pathname),
        sourceSlug: pending.sourceSlug,
        targetSlug: pending.targetSlug,
      })
    }

    const hasRecommendations = readAlsoCount > 0
    if (!hasRecommendations) return

    const historyLength = window.history.length
    if (sentViewPostForHistory.current === historyLength) return
    sentViewPostForHistory.current = historyLength

    const viewId = createArticleViewId()
    setArticleViewContext(slug, viewId)
    sendTelemetryEvents([
      {
        name: 'view_post',
        props: {
          ...telemetryBaseContext(pathname),
          hasRecommendations: true,
          articleSlug: slug,
        },
      },
    ])
  }, [slug, readAlsoCount, pathname])

  return null
}
