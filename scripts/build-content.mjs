import { buildContentArtifacts } from '../src/features/content/build-catalog.ts'

const postsDir = process.env.CONTENT_POSTS_DIR ?? 'tests/fixtures/t05-posts'
const today = process.env.CONTENT_TODAY

try {
  const result = buildContentArtifacts({ postsDir, today })
  const slugs = result.publicPosts.map((post) => post.slug)
  console.log('Budowa katalogu treści: OK')
  console.log(`Publikacje: ${slugs.join(', ') || '(brak)'}`)
  console.log(`Szkice: ${result.draftPosts.map((post) => post.slug).join(', ') || '(brak)'}`)
  console.log(`Indeks wyszukiwania: ${result.searchIndexPath}`)
} catch (error) {
  console.error('Budowa katalogu treści: BŁĄD')
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
