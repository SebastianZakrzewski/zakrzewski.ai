// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedPublishedPost } from '../post-schema.ts'
import type { TocEntry } from '../extract-mdx-headings.ts'

export const publicPosts = [
  {
    "status": "published",
    "slug": "plan-eksperymentu-us19",
    "title": "Plan eksperymentu US19",
    "lead": "Lead planu do akceptacji US19 — bez deklarowanych wyników.",
    "author": "sebastian-zakrzewski",
    "category": "ai",
    "format": "experiment",
    "series": "laboratory",
    "tags": [],
    "publishedAt": "2026-12-20",
    "cover": {
      "file": "okladka.webp",
      "alt": "Okładka planu eksperymentu US19."
    },
    "sources": [],
    "experiment": {
      "stage": "plan",
      "question": "Czy asystent odczyta dostępność terminu w kalendarzu testowym?"
    },
    "file": "tests/fixtures/us19-p-posts/plan-eksperymentu-us19/index.mdx"
  }
] as ValidatedPublishedPost[]

export const readingMinutesBySlug = {
  "plan-eksperymentu-us19": 1
} as Record<string, number>

export const tableOfContentsBySlug = {
  "plan-eksperymentu-us19": [
    {
      "level": 2,
      "text": "Jak to sprawdzę?",
      "id": "jak-to-sprawdze"
    },
    {
      "level": 2,
      "text": "Co uznam za sukces?",
      "id": "co-uznam-za-sukces"
    }
  ]
} as Record<string, TocEntry[]>

export const searchIndexPublicPath = '/search/index.f879f6730054.json'

export const searchIndexHash = 'f879f6730054'
