import { describe, expect, it } from 'vitest'
import {
  authorProfile,
  footerContactLinks,
  getConfirmedSocialProfiles,
  isConfirmedSocialHref,
} from '../src/features/about/author-profile.ts'

describe('US16 · author profile', () => {
  it('AC16-N: pomija profile bez potwierdzonego adresu', () => {
    const confirmed = getConfirmedSocialProfiles([
      { id: 'instagram', label: 'Instagram' },
      { id: 'linkedin', label: 'LinkedIn', confirmedHref: '' },
      { id: 'github', label: 'GitHub', confirmedHref: '#' },
      { id: 'leak', label: 'Leak', confirmedHref: '//cdn.example.com/profile' },
      { id: 'broken', label: 'Broken', confirmedHref: 'not-a-valid-url' },
      { id: 'rss', label: 'RSS', confirmedHref: '/rss.xml' },
    ])
    expect(confirmed).toEqual([{ id: 'rss', label: 'RSS', href: '/rss.xml' }])
  })

  it('AC16-N: isConfirmedSocialHref odrzuca ścieżki protokołu-względne i błędne URL', () => {
    expect(isConfirmedSocialHref('//example.com/user')).toBe(false)
    expect(isConfirmedSocialHref('/\\evil.com')).toBe(false)
    expect(isConfirmedSocialHref('http://insecure.example')).toBe(false)
    expect(isConfirmedSocialHref('https://valid.example/profile')).toBe(true)
  })

  it('AC16-N: stopka nie zawiera pustych ani zastępczych odnośników', () => {
    const links = footerContactLinks()
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(isConfirmedSocialHref(link.href) || link.href === '/o-mnie#kontakt').toBe(true)
      expect(link.href).not.toBe('')
      expect(link.href).not.toBe('#')
    }
  })

  it('AC16-P: zatwierdzony adres e-mail i opisy projektów są dostępne w konfiguracji', () => {
    expect(authorProfile.email).toMatch(/@/)
    expect(authorProfile.sections.sellGenius.body).toMatch(/SellGenius/)
    expect(authorProfile.sections.settiaAi.body).toMatch(/Settia AI/)
  })
})
