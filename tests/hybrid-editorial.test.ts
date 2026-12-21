import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import data from '../src/design/tokens.json' with { type: 'json' }

describe('Hybrid Editorial · tokeny projektowe', () => {
  it('typografia UI i proporcje hero', () => {
    expect(data.type['font-ui']).toContain('Inter')
    expect(data.type['font-display']).toContain('Playfair')
    expect(data.type['font-body']).toContain('Lora')
    expect(data.layout['hero-left']).toBe('55%')
    expect(data.layout['hero-gap']).toBe('4%')
    expect(data.layout['hero-right']).toBe('41%')
    expect(data.controls['radius-pill']).toBe('9999px')
    expect(data.controls.radius).toBe('12px')
  })

  it('paleta jasna i ciemna z mockupu', () => {
    expect(data.themes.light.page).toBe('#FFFFFF')
    expect(data.themes.light.heading).toBe('#090C23')
    expect(data.themes.light.panel).toBe('#F4F5F8')
    expect(data.themes.light.accent).toBe('#123EB9')
    expect(data.themes.dark.page).toBe('#000000')
    expect(data.themes.dark.heading).toBe('#FAFAFA')
    expect(data.themes.dark.panel).toBe('#202024')
    expect(data.themes.dark.accent).toBe('#ACCFFF')
    expect(data.themes.dark['on-button-hover']).toBe('#000000')
  })

  it('karty poziome, box-sizing i CTA w źródle', () => {
    const card = readFileSync(
      new URL('../src/components/ArticleCard.module.css', import.meta.url),
      'utf8',
    )
    const globals = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')
    const hero = readFileSync(
      new URL('../src/features/home/HomeHeroActions.module.css', import.meta.url),
      'utf8',
    )
    expect(card).toContain('grid-template-columns: 45%')
    expect(card).toContain('grid-template-columns: 34%')
    const latestCss = readFileSync(
      new URL('../src/features/home/HomeLatestPosts.module.css', import.meta.url),
      'utf8',
    )
    expect(latestCss).toContain('grid-template-columns: 52% 44%')
    expect(latestCss).toContain('align-items: start')
    expect(latestCss).toContain('margin-top: 7%')
    expect(latestCss).toContain('flex-direction: column')
    const headerCss = readFileSync(
      new URL('../src/components/SiteHeader.module.css', import.meta.url),
      'utf8',
    )
    expect(headerCss).toMatch(/\.logo \{[\s\S]*transition: color var\(--z-feedback\) linear;/)
    expect(headerCss).toMatch(/\.logo:hover \{\s*color: var\(--z-hover\);/)
    expect(headerCss).toMatch(/\.logo:active \{\s*color: var\(--z-pressed\);/)
    expect(headerCss).toMatch(/\.logo span \{\s*color: inherit;/)
    expect(globals).toContain('box-sizing: border-box')
    expect(hero).toContain('height: 48px')
    expect(hero).not.toContain('filter:')
    const latest = readFileSync(
      new URL('../src/features/home/HomeLatestPosts.tsx', import.meta.url),
      'utf8',
    )
    const footer = readFileSync(
      new URL('../src/components/SiteFooter.module.css', import.meta.url),
      'utf8',
    )
    expect(latest).toContain('Wszystkie artykuły <span aria-hidden="true">→</span>')
    expect(footer).toMatch(/\.logo span \{\s*color: inherit;/)
    const article = readFileSync(
      new URL('../src/features/articles/article.module.css', import.meta.url),
      'utf8',
    )
    expect(article).toMatch(/\.experimentStatus[\s\S]*var\(--z-font-ui\)/)
    expect(article).toMatch(/\.shareManualInput[\s\S]*var\(--z-font-ui\)/)
  })

  it('makiety wersjonowane w repozytorium', () => {
    const base = new URL('../docs/makiety/hybrid-editorial/', import.meta.url)
    for (const name of [
      'zakrzewski-ai-hybryda-podglad.html',
      'zakrzewski-ai-hybryda-jasna.jpg',
      'zakrzewski-ai-hybryda-ciemna.jpg',
    ]) {
      const text = readFileSync(new URL(name, base), 'utf8')
      expect(text.length).toBeGreaterThan(100)
    }
  })
})
