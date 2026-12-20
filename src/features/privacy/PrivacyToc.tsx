'use client'

import { useRef } from 'react'
import type { PrivacySection } from './privacy-sections'
import styles from './privacy.module.css'

type PrivacyTocProps = {
  sections: PrivacySection[]
}

function focusSection(id: string) {
  const heading = document.getElementById(id)
  heading?.focus({ preventScroll: false })
  history.replaceState(null, '', `#${id}`)
}

export function PrivacyToc({ sections }: PrivacyTocProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null)

  return (
    <details className={styles.toc} open ref={detailsRef}>
      <summary className={styles.tocSummary}>Spis treści</summary>
      <nav aria-label="Spis treści polityki prywatności">
        <ol className={styles.tocList}>
          {sections.map((section, index) => (
            <li key={section.id}>
              <a
                className={styles.tocLink}
                href={`#${section.id}`}
                onClick={(event) => {
                  event.preventDefault()
                  focusSection(section.id)
                  if (detailsRef.current && window.matchMedia('(max-width: 759px)').matches) {
                    detailsRef.current.open = false
                  }
                }}
              >
                <span className={styles.tocNumber}>{index + 1}.</span>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  )
}
