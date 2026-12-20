'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useRef } from 'react'
import {
  CATEGORY_LABELS,
  FORMAT_LABELS,
  POST_CATEGORIES,
  POST_FORMATS,
} from '@/features/content/post-labels.ts'
import { buildArchiveHref } from './build-archive-href.ts'
import { parseArchiveFilterParams } from './parse-archive-filters.ts'
import styles from './ArchiveFilters.module.css'

const CATEGORY_OPTIONS = [
  { id: '', label: 'Wszystkie kategorie' },
  ...POST_CATEGORIES.map((id) => ({ id, label: CATEGORY_LABELS[id] })),
] as const

const FORMAT_OPTIONS = [
  { id: '', label: 'Wszystkie formaty' },
  ...POST_FORMATS.map((id) => ({ id, label: FORMAT_LABELS[id] })),
] as const

export const ARCHIVE_CATEGORY_SELECT_ID = 'archive-category-select'
export const ARCHIVE_FORMAT_SELECT_ID = 'archive-format-select'

type ArchiveFiltersProps = {
  showControls: boolean
}

function ArchiveFiltersPanel({ showControls }: ArchiveFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get('kategoria') ?? ''
  const formatParam = searchParams.get('format') ?? ''
  const { category, format } = parseArchiveFilterParams(categoryParam, formatParam)
  const filterKey = `${categoryParam}|${formatParam}`

  const categorySelectRef = useRef<HTMLSelectElement>(null)
  const formatSelectRef = useRef<HTMLSelectElement>(null)
  const selectCategoryRef = useRef<string>(category)
  const selectFormatRef = useRef<string>(format)

  selectCategoryRef.current = category
  selectFormatRef.current = format

  function navigate(nextCategory: string, nextFormat: string) {
    router.replace(buildArchiveHref(nextCategory, nextFormat), { scroll: false })
  }

  if (!showControls) {
    return null
  }

  return (
    <div className={styles.filters} data-testid="archive-filters">
      <div className={styles.controls}>
        <label>
          Kategoria
          <select
            key={`archive-category-${filterKey}`}
            ref={categorySelectRef}
            id={ARCHIVE_CATEGORY_SELECT_ID}
            className={styles.select}
            data-testid="archive-category-select"
            defaultValue={category}
            onChange={(event) => {
              const nextCategory = event.target.value
              selectCategoryRef.current = nextCategory
              navigate(nextCategory, formatSelectRef.current?.value ?? selectFormatRef.current)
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
            key={`archive-format-${filterKey}`}
            ref={formatSelectRef}
            id={ARCHIVE_FORMAT_SELECT_ID}
            className={styles.select}
            data-testid="archive-format-select"
            defaultValue={format}
            onChange={(event) => {
              const nextFormat = event.target.value
              selectFormatRef.current = nextFormat
              navigate(categorySelectRef.current?.value ?? selectCategoryRef.current, nextFormat)
            }}
          >
            {FORMAT_OPTIONS.map((option) => (
              <option key={option.label} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <output className={styles.status} aria-live="polite">
        Wybrane filtry: kategoria={category || 'wszystkie'}, format={format || 'wszystkie'}
      </output>
      <Link className={styles.fallback} href={buildArchiveHref(category, format)}>
        Odśwież listę z wybranymi filtrami
      </Link>
    </div>
  )
}

export function ArchiveFilters({ showControls }: ArchiveFiltersProps) {
  return (
    <Suspense fallback={<p className={styles.status}>Ładowanie filtrów…</p>}>
      <ArchiveFiltersPanel showControls={showControls} />
    </Suspense>
  )
}
