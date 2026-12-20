// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedPublishedPost } from '../post-schema.ts'
import type { TocEntry } from '../extract-mdx-headings.ts'

export const publicPosts = [
  {
    "status": "published",
    "slug": "jedyny-plan-eksperymentu",
    "title": "Jedyny plan US18",
    "lead": "Lead jedynego opublikowanego planu w wariancie brzegowym.",
    "author": "sebastian-zakrzewski",
    "category": "ai",
    "format": "experiment",
    "series": "laboratory",
    "tags": [],
    "publishedAt": "2026-12-20",
    "cover": {
      "file": "okladka.webp",
      "alt": "Okładka jedynego planu US18."
    },
    "sources": [],
    "experiment": {
      "stage": "plan",
      "question": "Czy pojedynczy plan jest widoczny na telefonie?"
    },
    "file": "tests/fixtures/us18-b-posts/jedyny-plan-eksperymentu/index.mdx"
  }
] as ValidatedPublishedPost[]

export const readingMinutesBySlug = {
  "jedyny-plan-eksperymentu": 1
} as Record<string, number>

export const tableOfContentsBySlug = {
  "jedyny-plan-eksperymentu": []
} as Record<string, TocEntry[]>

export const searchIndexPublicPath = '/search/index.fee1e8dbc950.json'

export const searchIndexHash = 'fee1e8dbc950'
