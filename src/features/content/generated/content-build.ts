// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedPublishedPost } from '../post-schema.ts'
import type { TocEntry } from '../extract-mdx-headings.ts'

export const publicPosts = [
  {
    "status": "published",
    "slug": "publikacja-gamma",
    "title": "Czy maszyna naprawdę wie, co mówi, gdy odpowiada na pytanie o przyszłość sztucznej inteligencji w polskim biznesie?",
    "lead": "Lead trzeciej publikacji w zestawie T05.",
    "author": "sebastian-zakrzewski",
    "category": "business",
    "format": "essay",
    "tags": [],
    "publishedAt": "2026-12-20",
    "cover": {
      "file": "okladka.webp",
      "alt": "Okładka trzeciej publikacji testowej."
    },
    "sources": [],
    "file": "tests/fixtures/t05-posts/publikacja-gamma/index.mdx"
  },
  {
    "status": "published",
    "slug": "publikacja-beta",
    "title": "Druga publikacja testowa",
    "lead": "Lead drugiej publikacji w zestawie T05.",
    "author": "sebastian-zakrzewski",
    "category": "technology",
    "format": "guide",
    "tags": [],
    "publishedAt": "2026-12-19",
    "cover": {
      "file": "okladka.webp",
      "alt": "Okładka drugiej publikacji testowej."
    },
    "sources": [],
    "file": "tests/fixtures/t05-posts/publikacja-beta/index.mdx"
  },
  {
    "status": "published",
    "slug": "publikacja-alfa",
    "title": "Pierwsza publikacja wyjatekxspotlight8731",
    "lead": "Lead pierwszej publikacji w zestawie T05.",
    "author": "sebastian-zakrzewski",
    "category": "ai",
    "format": "explainer",
    "tags": [
      "wyjatekxspotlight8731"
    ],
    "publishedAt": "2026-12-18",
    "updatedAt": "2026-12-19",
    "cover": {
      "file": "okladka.webp",
      "alt": "Okładka pierwszej publikacji testowej."
    },
    "sources": [
      {
        "title": "Źródło testowe A",
        "url": "https://example.com/zrodlo-a"
      },
      {
        "title": "Źródło testowe B",
        "url": "https://example.com/zrodlo-b"
      }
    ],
    "file": "tests/fixtures/t05-posts/publikacja-alfa/index.mdx"
  }
] as ValidatedPublishedPost[]

export const readingMinutesBySlug = {
  "publikacja-gamma": 1,
  "publikacja-beta": 1,
  "publikacja-alfa": 1
} as Record<string, number>

export const tableOfContentsBySlug = {
  "publikacja-gamma": [],
  "publikacja-beta": [],
  "publikacja-alfa": [
    {
      "level": 2,
      "text": "Wprowadzenie",
      "id": "wprowadzenie"
    },
    {
      "level": 2,
      "text": "Drugi rozdział",
      "id": "drugi-rozdzial"
    },
    {
      "level": 2,
      "text": "Zakończenie",
      "id": "zakonczenie"
    }
  ]
} as Record<string, TocEntry[]>

export const searchIndexPublicPath = '/search/index.1cd790659551.json'

export const searchIndexHash = '1cd790659551'
