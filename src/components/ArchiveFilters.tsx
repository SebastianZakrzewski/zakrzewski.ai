'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { CATEGORY_LABELS, FORMAT_LABELS } from '@/features/content/post-labels.ts'
import { POST_CATEGORIES, POST_FORMATS } from '@/features/content/post-schema.ts'
import styles from './ArchiveFilters.module.css'

const CATEGORY_OPTIONS = [
  { id: '', label: 'Wszystkie kategorie' },
  ...POST_CATEGORIES.map((id) => ({ id, label: CATEGORY_LABELS[id] })),
] as const

const FORMAT_OPTIONS = [
  { id: '', label: 'Wszystkie formaty' },
  ...POST_FORMATS.map((id) => ({ id, label: FORMAT_LABELS[id] })),
] as const

function buildHref(category: string, format: string): string {
  const params = new URLSearchParams()
  if (category) params.set('kategoria', category)
  if (format) params.set('format', format)
  const query = params.toString()
  return query ? `/artykuly?${query}` : '/artykuly'
}

function ArchiveFiltersPanel() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const category = searchParams.get('kategoria') ?? ''
  const format = searchParams.get('format') ?? ''

  function navigate(nextCategory: string, nextFormat: string) {
    router.replace(buildHref(nextCategory, nextFormat), { scroll: false })
  }

  return (
    <div className={styles.filters} data-testid="archive-filters">
      <label>
        Kategoria
        <select
          className={styles.select}
          value={category}
          onChange={(event) => {
            navigate(event.target.value, format)
          }}
        >
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option.label} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Format
        <select
          className={styles.select}
          value={format}
          onChange={(event) => {
            navigate(category, event.target.value)
          }}
        >
          {FORMAT_OPTIONS.map((option) => (
            <option key={option.label} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <output className={styles.status} aria-live="polite">
        Wybrane filtry: kategoria={category || 'wszystkie'}, format={format || 'wszystkie'}
      </output>
      <Link className={styles.fallback} href={buildHref(category, format)}>
        Odśwież listę z wybranymi filtrami
      </Link>
    </div>
  )
}

export function ArchiveFilters() {
  return (
    <Suspense fallback={<p className={styles.status}>Ładowanie filtrów…</p>}>
      <ArchiveFiltersPanel />
    </Suspense>
  )
}
