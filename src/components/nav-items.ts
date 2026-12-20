export const NAV_ITEMS = [
  { href: '/artykuly', label: 'Artykuły' },
  { href: '/laboratorium', label: 'Laboratorium' },
  { href: '/o-mnie', label: 'O mnie' },
] as const

export function isNavActive(href: string, pathname: string) {
  if (href === '/artykuly') return pathname === href || pathname.startsWith('/artykuly/')
  return pathname === href
}
