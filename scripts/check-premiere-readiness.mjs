import { validateContentOrThrow } from '../src/features/content/catalog.ts'
import {
  formatPremiereReadinessIssues,
  validatePremiereReadiness,
} from '../src/features/content/premiere-readiness.ts'

const postsDir = process.env.CONTENT_POSTS_DIR ?? 'content/posts'
const today = process.env.CONTENT_TODAY

const catalog = validateContentOrThrow({ postsDir, today })
const issues = validatePremiereReadiness({
  cwd: process.cwd(),
  postsDir,
  publicPosts: catalog.publicPosts,
})

if (issues.length > 0) {
  console.error('Gotowość premierowa US31: BŁĄD')
  console.error(formatPremiereReadinessIssues(issues))
  process.exit(1)
}

console.log('Gotowość premierowa US31: OK')
console.log(
  `Zweryfikowano ${catalog.publicPosts.length} publikacji premierowych i zasoby portretu.`,
)
