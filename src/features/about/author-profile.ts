import { z } from 'zod'

const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith('https://'), {
    message: 'potwierdzony profil wymaga adresu HTTPS',
  })

export type SocialProfileEntry = {
  id: string
  label: string
  confirmedHref?: string
}

export type AuthorProfile = {
  id: 'sebastian-zakrzewski'
  name: string
  tagline: string
  email: string
  aboutPath: '/o-mnie'
  contactHash: '#kontakt'
  sections: {
    history: string
    work: string
    sellGenius: { title: string; body: string }
    settiaAi: { title: string; body: string }
    writing: string
  }
  socialProfiles: SocialProfileEntry[]
}

const emailSchema = z.string().email()

export const authorProfile: AuthorProfile = {
  id: 'sebastian-zakrzewski',
  name: 'Sebastian Zakrzewski',
  tagline: 'Tworzę, testuję i wyjaśniam sztuczną inteligencję.',
  email: 'kontakt@zakrzewski.ai',
  aboutPath: '/o-mnie',
  contactHash: '#kontakt',
  sections: {
    history:
      'Zacząłem od prostych automatyzacji i szybko zobaczyłem, że sama odpowiedź modelu to za mało, by ufać systemowi w prawdziwej sprzedaży i obsłudze.',
    work: 'Projektuję asystentów AI do sprzedaży i obsługi klienta, automatyzację procesów oraz integracje z narzędziami, z których korzystają zespoły.',
    sellGenius: {
      title: 'SellGenius',
      body: 'SellGenius to firma, która wdraża rozwiązania AI w organizacjach — od pierwszego pytania biznesowego po bezpieczne uruchomienie w produkcji.',
    },
    settiaAi: {
      title: 'Settia AI',
      body: 'Settia AI to produkt, który rozwijam jako odpowiedź na powtarzalne wyzwania w przekazywaniu zapytań i jakości danych w CRM.',
    },
    writing:
      'Piszę, żeby pokazać, jak samodzielnie sprawdzać możliwości i ograniczenia AI — z eksperymentami opisanymi w Laboratorium.',
  },
  socialProfiles: [
    { id: 'instagram', label: 'Instagram' },
    { id: 'linkedin', label: 'LinkedIn' },
    { id: 'github', label: 'GitHub' },
    {
      id: 'rss',
      label: 'RSS',
      confirmedHref: '/rss.xml',
    },
  ],
}

emailSchema.parse(authorProfile.email)

export type ConfirmedSocialProfile = {
  id: string
  label: string
  href: string
}

export function isConfirmedSocialHref(href: string | undefined): href is string {
  if (href === undefined) return false
  const trimmed = href.trim()
  if (trimmed.length === 0 || trimmed === '#') return false
  if (trimmed.startsWith('//')) return false
  if (trimmed.includes('\\')) return false
  if (trimmed.startsWith('/')) return trimmed.length > 1
  return httpsUrlSchema.safeParse(trimmed).success
}

export function getConfirmedSocialProfiles(
  profiles: readonly SocialProfileEntry[] = authorProfile.socialProfiles,
): ConfirmedSocialProfile[] {
  const confirmed: ConfirmedSocialProfile[] = []
  for (const profile of profiles) {
    if (!isConfirmedSocialHref(profile.confirmedHref)) continue
    confirmed.push({
      id: profile.id,
      label: profile.label,
      href: profile.confirmedHref,
    })
  }
  return confirmed
}

export function authorContactHref(): string {
  return `${authorProfile.aboutPath}${authorProfile.contactHash}`
}

export function authorMailtoHref(email: string = authorProfile.email): string {
  return `mailto:${email}`
}

export function footerContactLinks(): Array<{ label: string; href: string }> {
  return [
    { label: 'Kontakt', href: authorContactHref() },
    ...getConfirmedSocialProfiles().map((profile) => ({
      label: profile.label,
      href: profile.href,
    })),
  ]
}
