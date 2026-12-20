export type PageType =
  'home' | 'archive' | 'article' | 'laboratory' | 'about' | 'privacy' | 'not_found' | 'other'

export function pageTypeFromPathname(pathname: string): PageType {
  const path = pathname.split('?')[0]?.split('#')[0] ?? '/'
  if (path === '/') return 'home'
  if (path === '/artykuly' || path.startsWith('/artykuly?')) return 'archive'
  if (path.startsWith('/artykuly/')) return 'article'
  if (path === '/laboratorium') return 'laboratory'
  if (path === '/o-mnie') return 'about'
  if (path === '/polityka-prywatnosci') return 'privacy'
  return 'other'
}
