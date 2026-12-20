import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'
import { DRAFT_COVER_BYTES, DRAFT_MARKER } from '../src/features/content/synthetic-markers.ts'

const DRAFT_SLUG = 'testowy-szkic'
const DRAFT_COVER_FILE = 'szkic-wylacznie.webp'
const DRAFT_PUBLIC_ASSET = `/posts/${DRAFT_SLUG}/${DRAFT_COVER_FILE}`
const PUBLIC_SLUGS = ['publikacja-alfa', 'publikacja-beta', 'publikacja-gamma']
const PREVIEW_TOKEN = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

function walkFiles(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walkFiles(path, files)
    else files.push(path)
  }
  return files
}

function assertNoDraftLeak(text: string, context: string): void {
  expect(text.includes(DRAFT_MARKER), `${context}: marker`).toBe(false)
  expect(text.includes(DRAFT_SLUG), `${context}: slug`).toBe(false)
  expect(text.includes(DRAFT_COVER_FILE), `${context}: cover file name`).toBe(false)
  expect(text.includes(DRAFT_COVER_BYTES), `${context}: cover bytes`).toBe(false)
}

test.describe('US02 · Prywatny szkic (T05)', () => {
  test('AC02-P: autor z tokenem widzi szkic; publicznie są trzy publikacje', async ({
    request,
  }) => {
    const preview = await request.get(`/podglad/artykuly/${DRAFT_SLUG}`, {
      headers: { 'x-preview-access': PREVIEW_TOKEN },
    })
    expect(preview.status()).toBe(200)
    const previewHtml = await preview.text()
    expect(previewHtml).toContain(DRAFT_MARKER)
    expect(previewHtml).toContain('data-testid="draft-cover"')

    const cover = await request.get(`/podglad/zasoby/${DRAFT_SLUG}/${DRAFT_COVER_FILE}`, {
      headers: { 'x-preview-access': PREVIEW_TOKEN },
    })
    expect(cover.status()).toBe(200)
    expect(await cover.text()).toContain(DRAFT_COVER_BYTES)

    for (const slug of PUBLIC_SLUGS) {
      expect((await request.get(`/artykuly/${slug}`)).status()).toBe(200)
    }

    const rss = await request.get('/rss.xml')
    expect(rss.status()).toBe(200)
    const rssText = await rss.text()
    for (const slug of PUBLIC_SLUGS) {
      expect(rssText).toContain(`/artykuly/${slug}`)
    }
    assertNoDraftLeak(rssText, 'rss')

    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    const sitemapText = await sitemap.text()
    for (const slug of PUBLIC_SLUGS) {
      expect(sitemapText).toContain(`/artykuly/${slug}`)
    }
    assertNoDraftLeak(sitemapText, 'sitemap')

    const searchIndex = readFileSync(
      join(process.cwd(), 'public/search', readdirSync(join(process.cwd(), 'public/search'))[0]!),
      'utf8',
    )
    assertNoDraftLeak(searchIndex, 'search index')
  })

  test('AC02-N: gość (brak tokenu, APP_ENV≠local) nie widzi szkicu w HTTP ani artefaktach', async ({
    request,
  }) => {
    expect((await request.get(`/artykuly/${DRAFT_SLUG}`)).status()).toBe(404)
    expect((await request.get(DRAFT_PUBLIC_ASSET)).status()).toBe(404)
    expect((await request.get(`/content/posts/${DRAFT_SLUG}/index.mdx`)).status()).toBe(404)

    expect((await request.get(`/podglad/artykuly/${DRAFT_SLUG}`)).status()).toBe(401)
    expect((await request.get(`/podglad/zasoby/${DRAFT_SLUG}/${DRAFT_COVER_FILE}`)).status()).toBe(
      401,
    )

    const publicPostHtml = await (await request.get(`/artykuly/${PUBLIC_SLUGS[0]}`)).text()
    assertNoDraftLeak(publicPostHtml, 'public article html')

    const nextDir = join(process.cwd(), '.next')
    for (const path of walkFiles(nextDir)) {
      if (
        !path.endsWith('.html') &&
        !path.endsWith('.rsc') &&
        !path.endsWith('.js') &&
        !path.endsWith('.json')
      ) {
        continue
      }
      assertNoDraftLeak(readFileSync(path, 'utf8'), path)
    }

    const publicRoot = join(process.cwd(), 'public')
    for (const path of walkFiles(publicRoot)) {
      if (path.includes(`${join('search', 'index.')}`) || path.includes(join('posts', ''))) {
        assertNoDraftLeak(readFileSync(path, 'utf8'), path)
      }
    }

    assertNoDraftLeak(await (await request.get('/rss.xml')).text(), 'rss guest')
  })
})
