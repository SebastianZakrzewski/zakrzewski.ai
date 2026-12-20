/**
 * Generuje raster portretu 1200×1200 i okładki premierowe 1600×1200 (US31).
 * Uruchom: node scripts/generate-premiere-assets.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

function crc32(buffer) {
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

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  const crcPayload = Buffer.concat([typeBuf, data])
  crcBuf.writeUInt32BE(crc32(crcPayload), 0)
  return Buffer.concat([length, typeBuf, data, crcBuf])
}

function createPng(width, height, pixelAt) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const rowSize = 1 + width * 4
  const raw = Buffer.alloc(rowSize * height)
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowSize
    raw[rowStart] = 0
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixelAt(x, y, width, height)
      const i = rowStart + 1 + x * 4
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = a
    }
  }

  const idat = deflateSync(raw, { level: 9 })
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t)
}

function portraitPixel(x, y, width, height) {
  const cx = width / 2
  const cy = height * 0.42
  const dx = (x - cx) / (width * 0.35)
  const dy = (y - cy) / (height * 0.38)
  const face = dx * dx + dy * dy
  const bgTop = [0xe8, 0xf0, 0xff]
  const bgBottom = [0xd6, 0xe4, 0xff]
  const t = y / (height - 1)
  const base = [
    lerp(bgTop[0], bgBottom[0], t),
    lerp(bgTop[1], bgBottom[1], t),
    lerp(bgTop[2], bgBottom[2], t),
  ]
  if (face < 1) {
    return [0x1f, 0x4e, 0x9f, 255]
  }
  return [...base, 255]
}

function coverPixel(x, y, width, height, accent) {
  const band = Math.sin((x / width) * Math.PI * 2) * 0.04
  const t = y / (height - 1) + band
  const [r1, g1, b1] = accent.bg
  const [r2, g2, b2] = accent.fg
  const r = lerp(r1, r2, t)
  const g = lerp(g1, g2, t)
  const b = lerp(b1, b2, t)
  const stripe = x > width * 0.62 && y > height * 0.18 && y < height * 0.82
  if (stripe) {
    return [0xff, 0xff, 0xff, Math.round(42 + 30 * Math.sin(y / 24))]
  }
  return [r, g, b, 255]
}

const root = process.cwd()
mkdirSync(join(root, 'public/images'), { recursive: true })

writeFileSync(
  join(root, 'public/images/sebastian-portrait-1200.png'),
  createPng(1200, 1200, portraitPixel),
)

const covers = [
  {
    dir: 'content/posts/czy-maszyna-wie-co-mowi',
    accent: { bg: [0x1a, 0x3d, 0x7a], fg: [0x6b, 0x9d, 0xf5] },
  },
  {
    dir: 'content/posts/kiedy-chatbot-staje-sie-agentem',
    accent: { bg: [0x0f, 0x2d, 0x5c], fg: [0x4f, 0xc3, 0xf7] },
  },
  {
    dir: 'content/posts/ile-kosztuje-jedna-odpowiedz-ai',
    accent: { bg: [0x12, 0x3a, 0x2f], fg: [0x7d, 0xe2, 0xb5] },
  },
]

for (const cover of covers) {
  mkdirSync(join(root, cover.dir), { recursive: true })
  const out = join(root, cover.dir, 'okladka.png')
  writeFileSync(
    out,
    createPng(1600, 1200, (x, y, w, h) => coverPixel(x, y, w, h, cover.accent)),
  )
}

console.log('Wygenerowano portret 1200×1200 i trzy okładki 1600×1200.')
