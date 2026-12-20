'use client'

import { useCallback, useEffect, useId, useState } from 'react'
import { Icon } from '@/components/Icon.tsx'
import {
  clipboardWriteAvailable,
  copyArticleUrl,
  navigatorShareAvailable,
  shareArticleUrl,
} from './article-share.ts'
import styles from './article.module.css'

type ArticleShareProps = {
  shareUrl: string
  title: string
}

type UiMode = 'native-share' | 'copy-link'

export function ArticleShare({ shareUrl, title }: ArticleShareProps) {
  const [uiMode, setUiMode] = useState<UiMode>('copy-link')
  const [copyConfirmed, setCopyConfirmed] = useState(false)
  const [manualFallback, setManualFallback] = useState(false)
  const [busy, setBusy] = useState(false)
  const statusId = useId()
  const manualFieldId = useId()

  useEffect(() => {
    setUiMode(navigatorShareAvailable() ? 'native-share' : 'copy-link')
  }, [])

  const resetFeedback = useCallback(() => {
    setCopyConfirmed(false)
    setManualFallback(false)
  }, [])

  const showManualFallback = useCallback(() => {
    setCopyConfirmed(false)
    setManualFallback(true)
  }, [])

  const handleNativeShare = useCallback(async () => {
    setBusy(true)
    try {
      const outcome = await shareArticleUrl(shareUrl, title)
      if (outcome === 'aborted' || outcome === 'shared') {
        return
      }
      if (outcome === 'unavailable') {
        setUiMode('copy-link')
        return
      }
      const copyOutcome = await copyArticleUrl(shareUrl)
      if (copyOutcome === 'copied') {
        setManualFallback(false)
        setCopyConfirmed(true)
        return
      }
      showManualFallback()
    } finally {
      setBusy(false)
    }
  }, [shareUrl, title, showManualFallback])

  const handleCopyLink = useCallback(async () => {
    if (!clipboardWriteAvailable()) {
      showManualFallback()
      return
    }
    setBusy(true)
    setCopyConfirmed(false)
    setManualFallback(false)
    try {
      const outcome = await copyArticleUrl(shareUrl)
      if (outcome === 'copied') {
        setCopyConfirmed(true)
        return
      }
      showManualFallback()
    } finally {
      setBusy(false)
    }
  }, [shareUrl, showManualFallback])

  const handleClick = () => {
    resetFeedback()
    void (uiMode === 'native-share' ? handleNativeShare() : handleCopyLink())
  }

  const actionLabel = uiMode === 'native-share' ? 'Udostępnij' : 'Kopiuj link'
  const iconName = uiMode === 'native-share' ? 'share' : 'copy'

  return (
    <div className={styles.share} data-testid="article-share">
      <button
        type="button"
        className={styles.shareButton}
        onClick={handleClick}
        disabled={busy}
        aria-describedby={
          copyConfirmed || manualFallback
            ? `${statusId} ${manualFallback ? manualFieldId : ''}`.trim()
            : undefined
        }
        data-testid="article-share-action"
      >
        <Icon name={iconName} size="small" />
        <span>{actionLabel}</span>
      </button>
      {copyConfirmed ? (
        <p
          id={statusId}
          className={styles.shareStatus}
          role="status"
          data-testid="article-share-success"
        >
          Skopiowano
        </p>
      ) : null}
      {manualFallback ? (
        <div className={styles.shareManual} data-testid="article-share-manual">
          <label className={styles.shareManualLabel} htmlFor={manualFieldId}>
            Zaznacz adres ręcznie
          </label>
          <input
            id={manualFieldId}
            className={styles.shareManualInput}
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(event) => event.currentTarget.select()}
            data-testid="article-share-manual-url"
          />
          <span id={statusId} className={styles.visuallyHidden} role="status">
            Nie udało się zapisać linku w schowku. Adres jest gotowy do ręcznego skopiowania.
          </span>
        </div>
      ) : null}
    </div>
  )
}
