import {
  ContentValidationError,
  formatContentIssues,
} from '../src/features/content/content-error.ts'
import { validateContentOrThrow } from '../src/features/content/catalog.ts'

const postsDir = process.env.CONTENT_POSTS_DIR ?? 'content/posts'
const today = process.env.CONTENT_TODAY

try {
  const catalog = validateContentOrThrow({ postsDir, today })
  const slugs = catalog.publicPosts.map((post) => post.slug)
  console.log('Walidacja treści: OK')
  console.log(`Katalog publiczny: ${slugs.length === 0 ? '(pusty)' : slugs.join(', ')}`)
} catch (error) {
  if (error instanceof ContentValidationError) {
    console.error('Walidacja treści: BŁĄD')
    console.error(formatContentIssues(error.issues))
    process.exit(1)
  }
  throw error
}
