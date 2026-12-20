import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { afterEach, describe, expect, it } from 'vitest'
import { readPngDimensions } from '../src/features/content/image-dimensions.ts'
import {
  MIN_COVER_HEIGHT_PX,
  MIN_COVER_WIDTH_PX,
  PREMIERE_POST_SLUGS,
} from '../src/features/content/premiere-config.ts'
import {
  validateAuthorContact,
  validateCoverDimensions,
  validateJokeVariants,
  validatePortraitAssets,
  validatePremierePlaceholders,
  validatePremiereReadiness,
} from '../src/features/content/premiere-readiness.ts'
import { loadContentCatalog } from '../src/features/content/catalog.ts'

const TODAY = '2026-12-20'
const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
  tempDirs.length = 0
})

function trackDir(dir: string): string {
  tempDirs.push(dir)
  return dir
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i]
    for (let j = 0; j < 8; j += 1) {
      const mask = -(crc & 1)
      crc = (crc >>> 1) ^ (0xedb88320 & mask)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([length, typeBuf, data, crcBuf])
}

function createFlatPng(width: number, height: number): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  const rowSize = 1 + width * 3
  const raw = Buffer.alloc(rowSize * height)
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowSize
    raw[rowStart] = 0
    raw.fill(0x88, rowStart + 1, rowStart + rowSize)
  }
  const idat = deflateSync(raw)
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

describe('US31 · gotowość premierowa', () => {
  it('AC31-B: okładka 1599 × 1200 px nie przechodzi walidacji wymiarów', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us31-cover-')))
    const coverPath = join(work, 'za-mala.png')
    writeFileSync(coverPath, createFlatPng(1599, MIN_COVER_HEIGHT_PX))
    const dims = readPngDimensions(createFlatPng(1599, MIN_COVER_HEIGHT_PX))
    expect(dims?.width).toBe(MIN_COVER_WIDTH_PX - 1)
    const issues = validateCoverDimensions(coverPath, 'test-slug')
    expect(issues.length).toBeGreaterThan(0)
    expect(issues[0]?.message).toMatch(/1599 × 1200/)
    expect(issues[0]?.message).toMatch(/wymień plik okładki/)
  })

  it('AC31-N: brak cover.rights zgłasza brak w protokole gotowości', () => {
    const work = trackDir(mkdtempSync(join(tmpdir(), 'us31-rights-')))
    const postsDir = join(work, 'posts')
    const slug = 'czy-maszyna-wie-co-mowi'
    const postDir = join(postsDir, slug)
    mkdirSync(postDir, { recursive: true })
    writeFileSync(
      join(postDir, 'okladka.png'),
      createFlatPng(MIN_COVER_WIDTH_PX, MIN_COVER_HEIGHT_PX),
    )
    writeFileSync(
      join(postDir, 'index.mdx'),
      `export const post = { status: 'published', title: 'T', lead: 'L', author: 'sebastian-zakrzewski', category: 'ai', format: 'explainer', publishedAt: '2026-12-17', cover: { file: 'okladka.png', alt: 'Alt', coverCrop: '50% 50%' }, sources: [{ title: 'S', url: 'https://example.com/s' }] }\n\n## Treść\n\n## Wariant 1\n\nA\n\n## Wariant 2\n\nB\n`,
    )

    const catalog = loadContentCatalog({ postsDir, today: TODAY })
    const issues = validatePremiereReadiness({
      cwd: process.cwd(),
      postsDir,
      publicPosts: catalog.publicPosts,
    })
    expect(issues.some((item) => item.code === 'cover-rights')).toBe(true)
  })

  it('AC31-N: placeholder TODO w treści premierowej jest odrzucany', () => {
    const issues = validatePremierePlaceholders(
      '## Wariant 1\n\nTODO: uzupełnić żart\n',
      'czy-maszyna-wie-co-mowi',
    )
    expect(issues.some((item) => item.code === 'content-placeholder')).toBe(true)
  })

  it('AC31-N: artykuł o humorze bez Wariantu 2 nie przechodzi', () => {
    const issues = validateJokeVariants('## Wariant 1\n\nTylko jeden żart.\n')
    expect(issues.some((item) => item.code === 'content-joke-variants')).toBe(true)
  })

  it('AC31-N: niepoprawny adres kontaktu jest odrzucany', () => {
    expect(validateAuthorContact('niepoprawny-email')).toEqual([
      expect.objectContaining({ code: 'contact' }),
    ])
  })

  it('AC31-P: pakiet w content/posts przechodzi walidację zasobów i metadanych', () => {
    const postsDir = join(process.cwd(), 'content/posts')
    const catalog = loadContentCatalog({ postsDir, today: TODAY })
    expect(catalog.publicPosts.map((post) => post.slug).sort()).toEqual(
      [...PREMIERE_POST_SLUGS].sort(),
    )

    const portraitIssues = validatePortraitAssets(process.cwd())
    expect(portraitIssues).toEqual([])

    const contactIssues = validateAuthorContact()
    expect(contactIssues).toEqual([])

    const issues = validatePremiereReadiness({
      cwd: process.cwd(),
      postsDir,
      publicPosts: catalog.publicPosts,
    })
    expect(issues).toEqual([])
  })
})
