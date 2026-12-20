// wygenerowano przez scripts/build-content.mjs — nie edytuj ręcznie
import type { ValidatedDraft, ValidatedPublishedPost } from '../post-schema.ts'

export const contentPostsDir = 'tests/fixtures/t05-posts'

export const publicPosts = [
  {
    "status": "published",
    "slug": "publikacja-gamma",
    "title": "Trzecia publikacja testowa",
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
    "title": "Pierwsza publikacja testowa",
    "lead": "Lead pierwszej publikacji w zestawie T05.",
    "author": "sebastian-zakrzewski",
    "category": "ai",
    "format": "explainer",
    "tags": [],
    "publishedAt": "2026-12-18",
    "cover": {
      "file": "okladka.webp",
      "alt": "Okładka pierwszej publikacji testowej."
    },
    "sources": [],
    "file": "tests/fixtures/t05-posts/publikacja-alfa/index.mdx"
  }
] as ValidatedPublishedPost[]

export const draftPosts = [
  {
    "slug": "testowy-szkic",
    "title": "Testowy szkic"
  }
] as Pick<ValidatedDraft, 'slug' | 'title'>[]

export const searchIndexPublicPath = '/search/index.c5ce67ebc12a.json'

export const searchIndexHash = 'c5ce67ebc12a'
