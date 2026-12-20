import { checkPreviewAccess } from '@/features/content/preview-access.server.ts'
import { readDraftCoverAsset } from '@/features/content/draft-preview.server.ts'

export const dynamic = 'force-dynamic'

type RouteContext = {
  params: Promise<{ slug: string; file: string }>
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const access = checkPreviewAccess(request.headers)
  if (!access.allowed) {
    return new Response('Brak dostępu do podglądu', {
      status: 401,
      headers: { 'X-Robots-Tag': 'noindex, nofollow' },
    })
  }

  const { slug, file } = await context.params
  const body = readDraftCoverAsset(slug, file)
  if (!body) {
    return new Response('Nie znaleziono', { status: 404 })
  }

  return new Response(new Uint8Array(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
