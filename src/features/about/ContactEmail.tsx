'use client'

import { useCallback, useId, useState } from 'react'
import { authorMailtoHref } from './author-profile.ts'
import styles from './about.module.css'

type ContactEmailProps = {
  email: string
}

type CopyState = 'idle' | 'copied' | 'error'

export function ContactEmail({ email }: ContactEmailProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const statusId = useId()

  const copyEmail = useCallback(async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        setCopyState('error')
        return
      }
      await navigator.clipboard.writeText(email)
      setCopyState('copied')
    } catch {
      setCopyState('error')
    }
  }, [email])

  return (
    <p className={styles.contactRow} data-testid="about-contact-email">
      <a
        className={styles.contactMailto}
        href={authorMailtoHref(email)}
        data-telemetry-contact="email"
      >
        {email}
      </a>
      <button
        type="button"
        className={styles.copyButton}
        onClick={() => {
          void copyEmail()
        }}
        aria-describedby={copyState === 'idle' ? undefined : statusId}
        data-testid="about-contact-copy"
      >
        Kopiuj adres
      </button>
      {copyState === 'copied' ? (
        <span id={statusId} className={styles.copyStatus} role="status">
          Skopiowano
        </span>
      ) : null}
      {copyState === 'error' ? (
        <span id={statusId} className={styles.copyStatus} role="status">
          Zaznacz adres ręcznie
        </span>
      ) : null}
    </p>
  )
}
