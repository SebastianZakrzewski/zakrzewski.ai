import { NextResponse, type NextRequest } from 'next/server'
import { checkPreviewAccess } from './features/content/preview-access-edge.ts'
import { buildSecurityHeaders } from '../scripts/security-headers.mjs'

function withSecurityHeaders(response: NextResponse): NextResponse {
  for (const { key, value } of buildSecurityHeaders()) {
    response.headers.set(key, value)
  }
  return response
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/content/posts')) {
    return withSecurityHeaders(new NextResponse('Nie znaleziono', { status: 404 }))
  }

  if (pathname.startsWith('/podglad')) {
    const access = checkPreviewAccess(request.headers)
    if (!access.allowed) {
      return withSecurityHeaders(new NextResponse('Brak dostępu do podglądu', { status: 401 }))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/podglad/:path*', '/content/posts/:path*'],
}
