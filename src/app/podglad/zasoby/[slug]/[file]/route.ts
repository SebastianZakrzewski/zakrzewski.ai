import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { contentPostsDir, draftPosts } from '@/features/content/generated/content-build.ts'
import { checkPreviewAccess } from '@/features/content/preview-access.ts'

type RouteContext = {
  params: Promise<{ slug: string; file: string }>
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const access = checkPreviewAccess(request.headers)
  if (!access.allowed) {
    return new Response('Brak dostępu do podglądu', { status: 401 })
  }

  const { slug, file } = await context.params
  if (!draftPosts.some((post) => post.slug === slug)) {
    return new Response('Nie znaleziono', { status: 404 })
  }

  const postsRoot = resolve(process.cwd(), contentPostsDir)
  const assetPath = resolve(postsRoot, slug, file)
  if (!assetPath.startsWith(resolve(postsRoot, slug))) {
    return new Response('Nie znaleziono', { status: 404 })
  }

  try {
    const body = readFileSync(assetPath)
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  } catch {
    return new Response('Nie znaleziono', { status: 404 })
  }
}
