import { NextResponse, type NextRequest } from 'next/server'
import { checkPreviewAccess } from './features/content/preview-access-edge.ts'

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/content/posts')) {
    return new NextResponse('Nie znaleziono', { status: 404 })
  }

  if (pathname.startsWith('/podglad')) {
    const access = checkPreviewAccess(request.headers)
    if (!access.allowed) {
      return new NextResponse('Brak dostępu do podglądu', {
        status: 401,
        headers: { 'X-Robots-Tag': 'noindex, nofollow' },
      })
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/podglad/:path*', '/content/posts/:path*'],
}
