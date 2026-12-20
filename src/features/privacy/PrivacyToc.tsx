'use client'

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
  const list = (
    <ol className={styles.tocList}>
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            className={styles.tocLink}
            href={`#${section.id}`}
            onClick={(event) => {
              event.preventDefault()
              focusSection(section.id)
            }}
          >
            <span className={styles.tocNumber}>{index + 1}.</span>
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    <details className={styles.toc} open>
      <summary className={styles.tocSummary}>Spis treści</summary>
      <nav aria-label="Spis treści polityki prywatności">{list}</nav>
    </details>
  )
}
