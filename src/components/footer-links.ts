import {
  authorContactHref,
  getConfirmedSocialProfiles,
  type ConfirmedSocialProfile,
} from '@/features/about/author-profile.ts'
import type { IconName } from './Icon'

export const FOOTER_TAGLINE = 'Zrozumieć AI. Zrozumieć przyszłość.'

export const FOOTER_ON_SITE = [
  { href: '/artykuly', label: 'Artykuły' },
  { href: '/laboratorium', label: 'Laboratorium' },
  { href: '/o-mnie', label: 'O mnie' },
  { href: authorContactHref(), label: 'Kontakt' },
] as const

export type FooterWebLink = {
  href: string
  label: string
  external: boolean
  icon?: IconName
}

function toFooterWebLink(profile: ConfirmedSocialProfile): FooterWebLink {
  const external = profile.href.startsWith('http')
  return {
    href: profile.href,
    label: profile.label,
    external,
    icon: profile.id === 'rss' ? 'rss' : external ? 'external' : undefined,
  }
}

/** Tylko potwierdzone profile z author-profile (brandbook 02.4, US16 AC16-N). */
export const FOOTER_WEB_LINKS: readonly FooterWebLink[] =
  getConfirmedSocialProfiles().map(toFooterWebLink)
