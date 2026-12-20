export const FOOTER_TAGLINE = 'Zrozumieć AI. Zrozumieć przyszłość.'

export const FOOTER_ON_SITE = [
  { href: '/artykuly', label: 'Artykuły' },
  { href: '/laboratorium', label: 'Laboratorium' },
  { href: '/o-mnie', label: 'O mnie' },
  { href: '/o-mnie#kontakt', label: 'Kontakt' },
] as const

import type { IconName } from './Icon'

export type FooterWebLink = {
  href: string
  label: string
  external: boolean
  icon?: IconName
}

/** Tylko potwierdzone profile i działające odnośniki (brandbook 02.4). */
export const FOOTER_WEB_LINKS: readonly FooterWebLink[] = [
  { href: '/rss.xml', label: 'RSS', external: false, icon: 'rss' },
]
