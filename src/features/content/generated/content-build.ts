// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedPublishedPost } from '../post-schema.ts'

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

export const searchIndexPublicPath = '/search/index.f879f6730054.json'

export const searchIndexHash = 'f879f6730054'
