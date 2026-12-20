import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'
import { DRAFT_MARKER } from '../src/features/content/build-catalog.ts'

const DRAFT_SLUG = 'testowy-szkic'
const DRAFT_ASSET = `/posts/${DRAFT_SLUG}/szkic-wylacznie.webp`
const PUBLIC_SLUGS = ['publikacja-alfa', 'publikacja-beta', 'publikacja-gamma']

function walkFiles(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walkFiles(path, files)
    else files.push(path)
  }
  return files
}

test.describe('US02 · Prywatny szkic (T05)', () => {
  test('AC02-P: autor widzi szkic w podglądzie, publicznie są trzy publikacje', async ({
    request,
  }) => {
    const preview = await request.get(`/podglad/artykuly/${DRAFT_SLUG}`)
    expect(preview.status()).toBe(200)
    const previewHtml = await preview.text()
    expect(previewHtml).toContain(DRAFT_MARKER)
    expect(previewHtml).toContain('data-testid="draft-cover"')

    for (const slug of PUBLIC_SLUGS) {
      expect((await request.get(`/artykuly/${slug}`)).status()).toBe(200)
    }

    const rss = await request.get('/rss.xml')
    expect(rss.status()).toBe(200)
    const rssText = await rss.text()
    for (const slug of PUBLIC_SLUGS) {
      expect(rssText).toContain(`/artykuly/${slug}`)
    }
    expect(rssText).not.toContain(DRAFT_SLUG)
    expect(rssText).not.toContain(DRAFT_MARKER)

    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    const sitemapText = await sitemap.text()
    for (const slug of PUBLIC_SLUGS) {
      expect(sitemapText).toContain(`/artykuly/${slug}`)
    }
    expect(sitemapText).not.toContain(DRAFT_SLUG)

    const searchIndex = readFileSync(
      join(process.cwd(), 'public/search', readdirSync(join(process.cwd(), 'public/search'))[0]!),
      'utf8',
    )
    expect(searchIndex).not.toContain(DRAFT_MARKER)
    expect(searchIndex).not.toContain(DRAFT_SLUG)
  })

  test('AC02-N: znany slug szkicu i ilustracja zwracają 404 i nie występują w publicznych artefaktach', async ({
    request,
  }) => {
    expect((await request.get(`/artykuly/${DRAFT_SLUG}`)).status()).toBe(404)
    expect((await request.get(DRAFT_ASSET)).status()).toBe(404)
    expect((await request.get(`/content/posts/${DRAFT_SLUG}/index.mdx`)).status()).toBe(404)

    const publicPostHtml = await (await request.get(`/artykuly/${PUBLIC_SLUGS[0]}`)).text()
    expect(publicPostHtml).not.toContain(DRAFT_MARKER)
    expect(publicPostHtml).not.toContain('szkic-wylacznie')

    const nextDir = join(process.cwd(), '.next')
    const candidates = walkFiles(nextDir).filter(
      (path) =>
        (path.endsWith('.html') ||
          path.endsWith('.rsc') ||
          path.endsWith('.js') ||
          path.endsWith('.json')) &&
        !path.includes('/podglad/'),
    )
    for (const path of candidates) {
      const body = readFileSync(path, 'utf8')
      expect(body.includes(DRAFT_MARKER), path).toBe(false)
      expect(body.includes('szkic-wylacznie'), path).toBe(false)
    }

    const rssText = await (await request.get('/rss.xml')).text()
    expect(rssText).not.toContain(DRAFT_MARKER)
    expect(rssText).not.toContain('szkic-wylacznie')
  })
})
