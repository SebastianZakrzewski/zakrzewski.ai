import { test, expect } from '@playwright/test'

const PUBLIC_SLUGS = ['publikacja-alfa', 'publikacja-beta', 'publikacja-gamma']
const DRAFT_SLUG = 'testowy-szkic'
const PREVIEW_TOKEN = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'
const SITE = process.env.SITE_URL ?? 'http://127.0.0.1:3199'

function parseJsonLd(html: string): unknown[] {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  return scripts.map((match) => JSON.parse(match[1]!))
}

function findJsonLdByType(html: string, type: string): Record<string, unknown> | undefined {
  for (const node of parseJsonLd(html)) {
    if (node && typeof node === 'object' && (node as { '@type'?: string })['@type'] === type) {
      return node as Record<string, unknown>
    }
  }
  return undefined
}

test.describe('US04 · RSS i widoczność', () => {
  test('AC04-P: RSS, mapa, canonical, Open Graph, Article JSON-LD i profil autora', async ({
    request,
  }) => {
    const home = await request.get('/')
    expect(home.status()).toBe(200)
    const homeHtml = await home.text()
    expect(homeHtml).toMatch(/rel="canonical"/)
    const siteRoot = SITE.replace(/\/$/, '')
    expect(
      homeHtml.includes(`href="${siteRoot}"`) || homeHtml.includes(`href="${siteRoot}/"`),
    ).toBe(true)
    expect(homeHtml).toMatch(/og:image/)
    const homeOg =
      homeHtml.match(/property="og:image" content="([^"]+)"/) ??
      homeHtml.match(/property=\\"og:image\\",\\"content\\":\\"([^"\\]+)\\"/)
    expect(homeOg?.[1]).toBeTruthy()
    expect((await request.get(new URL(homeOg![1]!, SITE).pathname)).status()).toBe(200)

    const rss = await request.get('/rss.xml')
    expect(rss.status()).toBe(200)
    const rssText = await rss.text()
    expect(rssText).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    for (const slug of PUBLIC_SLUGS) {
      const canonical = `${SITE}/artykuly/${slug}`
      expect(rssText).toContain(canonical)
      expect(rssText).toContain(
        `<guid isPermaLink="false">tag:zakrzewski.ai,2026-12:${slug}</guid>`,
      )
    }
    expect(rssText).not.toContain(DRAFT_SLUG)
    expect(rssText).not.toContain('/podglad/')

    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    const sitemapText = await sitemap.text()
    for (const slug of PUBLIC_SLUGS) {
      expect(sitemapText).toContain(`${SITE}/artykuly/${slug}`)
    }
    expect(sitemapText).not.toContain(DRAFT_SLUG)
    expect(sitemapText).not.toContain('kategoria=')
    expect(sitemapText).not.toContain('/podglad')

    const article = await request.get(`/artykuly/${PUBLIC_SLUGS[0]}`)
    const articleHtml = await article.text()
    expect(articleHtml).toContain(
      `<link rel="canonical" href="${SITE}/artykuly/${PUBLIC_SLUGS[0]}"/>`,
    )
    expect(articleHtml).toContain('property="og:title"')
    expect(articleHtml).toContain('property="og:image"')
    expect(articleHtml).toContain('name="twitter:card"')

    const ogImageMatch = articleHtml.match(/property="og:image" content="([^"]+)"/)
    expect(ogImageMatch?.[1]).toBeTruthy()
    const ogResponse = await request.get(new URL(ogImageMatch![1]!, SITE).pathname)
    expect(ogResponse.status()).toBe(200)

    const articleLd = findJsonLdByType(articleHtml, 'Article')
    expect(articleLd?.headline).toBeTruthy()
    const author = articleLd?.author as { '@type'?: string; name?: string }
    expect(author?.['@type']).toBe('Person')
    expect(author?.name).toBe('Sebastian Zakrzewski')
    expect(articleHtml).toContain('Sebastian Zakrzewski')
    const publishedMeta = articleHtml.match(/property="article:published_time" content="([^"]+)"/)
    expect(publishedMeta?.[1]).toMatch(/2026-12/)

    const about = await request.get('/o-mnie')
    const aboutHtml = await about.text()
    const profileLd = findJsonLdByType(aboutHtml, 'ProfilePage')
    expect(profileLd?.['@type']).toBe('ProfilePage')
    const mainEntity = profileLd?.mainEntity as { '@type'?: string; name?: string }
    expect(mainEntity?.['@type']).toBe('Person')
    expect(mainEntity?.name).toBe('Sebastian Zakrzewski')

    const favicon = await request.get('/icon.svg')
    expect(favicon.status()).toBe(200)
    expect(favicon.headers()['content-type']).toContain('image')

    const aboutOg = aboutHtml.match(/property="og:image" content="([^"]+)"/)
    expect(aboutOg?.[1]).toBeTruthy()
    expect((await request.get(new URL(aboutOg![1]!, SITE).pathname)).status()).toBe(200)
  })

  test('AC04-N: szkic, podgląd i filtry poza publicznymi wykazami; podgląd chroniony i noindex', async ({
    request,
  }) => {
    const rssText = await (await request.get('/rss.xml')).text()
    const sitemapText = await (await request.get('/sitemap.xml')).text()
    for (const leak of [DRAFT_SLUG, '/podglad', 'kategoria=ai', 'format=essay']) {
      expect(rssText).not.toContain(leak)
      expect(sitemapText).not.toContain(leak)
    }

    const previewDenied = await request.get(`/podglad/artykuly/${DRAFT_SLUG}`)
    expect(previewDenied.status()).toBe(401)
    expect(previewDenied.headers()['x-robots-tag']).toContain('noindex')

    const previewAllowed = await request.get(`/podglad/artykuly/${DRAFT_SLUG}`, {
      headers: { 'x-preview-access': PREVIEW_TOKEN },
    })
    expect(previewAllowed.status()).toBe(200)
    const previewHtml = await previewAllowed.text()
    expect(previewHtml).toMatch(/noindex/i)
    expect(previewHtml).not.toContain('zakrzewski.ai · zakrzewski.ai')
    expect(previewHtml).toContain('<title>Podgląd:')
    expect(previewHtml).toContain('· zakrzewski.ai</title>')
    expect(previewAllowed.headers()['x-robots-tag']).toContain('noindex')

    const robots = await request.get('/robots.txt')
    expect(robots.status()).toBe(200)
    const robotsText = await robots.text()
    expect(robotsText.toLowerCase()).toContain('disallow: /')
  })
})
