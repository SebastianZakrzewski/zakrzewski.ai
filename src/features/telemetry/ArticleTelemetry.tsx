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
  releaseId: string
}

export function ArticleTelemetry({ slug, readAlsoCount, releaseId }: ArticleTelemetryProps) {
  const pathname = usePathname() ?? '/'
  const sentViewPostForHistory = useRef<number | null>(null)

  useEffect(() => {
    sentViewPostForHistory.current = null
  }, [slug])

  useEffect(() => {
    const pending = consumeConfirmedRelatedOpen(slug)
    if (pending) {
      trackTelemetryEvent('related_open', {
        ...telemetryBaseContext(pathname, releaseId),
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
          ...telemetryBaseContext(pathname, releaseId),
          hasRecommendations: true,
          articleSlug: slug,
        },
      },
    ])
  }, [slug, readAlsoCount, pathname, releaseId])

  return null
}
