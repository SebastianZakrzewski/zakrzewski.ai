/**
 * Generuje okładki premierowe 1600×1200 (US31). Portret wyświetlany:
 * public/images/sebastian-portrait.webp. Zdjęcie studyjne 1200×1200 wrzuca autor
 * pod public/images/sebastian-portrait-1200.png.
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

function jokeCover(x, y, width, height) {
  const top = [0xe8, 0xf0, 0xff, 255]
  const band = [0x1f, 0x4e, 0x9f, 255]
  const t = y / (height - 1)
  const base = [
    top[0] + (band[0] - top[0]) * t * 0.25,
    top[1] + (band[1] - top[1]) * t * 0.25,
    top[2] + (band[2] - top[2]) * t * 0.25,
    255,
  ]
  if (y > height * 0.78) {
    return band
  }
  if (x >= width * 0.08 && x < width * 0.42 && y >= height * 0.12 && y < height * 0.28) {
    return [255, 255, 255, 255]
  }
  if (x >= width * 0.46 && x < width * 0.8 && y >= height * 0.12 && y < height * 0.28) {
    return [255, 255, 255, 255]
  }
  if (x >= width * 0.1 && x < width * 0.9 && y >= height * 0.36 && y < height * 0.42) {
    return [0x6b, 0x9d, 0xf5, 255]
  }
  return base
}

function labCover(x, y, width, height) {
  const t = y / (height - 1)
  const r = Math.round(15 + t * 20)
  const g = Math.round(45 + t * 40)
  const b = Math.round(92 + t * 30)
  if (x > width * 0.55 && y > height * 0.15 && y < height * 0.85) {
    const col = Math.floor((x - width * 0.55) / (width * 0.12))
    const row = Math.floor((y - height * 0.15) / (height * 0.14))
    if (col >= 0 && col < 3 && row >= 0 && row < 4) {
      const filled = (col + row) % 2 === 0
      return filled ? [79, 195, 247, 220] : [30, 70, 120, 180]
    }
  }
  if (x < width * 0.48 && y > height * 0.2 && y < height * 0.8 && x % 80 < 12) {
    return [79, 195, 247, 200]
  }
  return [r, g, b, 255]
}

function costCover(x, y, width, height) {
  const bg = [18, 48, 42, 255]
  const bars = [
    { x0: 0.12, h: 0.35, color: [125, 226, 181, 255] },
    { x0: 0.32, h: 0.55, color: [94, 200, 160, 255] },
    { x0: 0.52, h: 0.78, color: [62, 175, 140, 255] },
    { x0: 0.72, h: 0.48, color: [94, 200, 160, 255] },
  ]
  const baseY = height * 0.82
  for (const bar of bars) {
    const left = width * bar.x0
    const right = left + width * 0.14
    const top = baseY - height * bar.h
    if (x >= left && x < right && y >= top && y <= baseY) {
      return bar.color
    }
  }
  if (y > height * 0.84 && y < height * 0.87 && x > width * 0.08 && x < width * 0.92) {
    return [230, 245, 240, 255]
  }
  const t = y / height
  return [bg[0] + t * 8, bg[1] + t * 10, bg[2] + t * 6, 255]
}

const root = process.cwd()
const covers = [
  {
    dir: 'content/posts/czy-maszyna-wie-co-mowi',
    pixelAt: jokeCover,
  },
  {
    dir: 'content/posts/kiedy-chatbot-staje-sie-agentem',
    pixelAt: labCover,
  },
  {
    dir: 'content/posts/ile-kosztuje-jedna-odpowiedz-ai',
    pixelAt: costCover,
  },
]

for (const cover of covers) {
  mkdirSync(join(root, cover.dir), { recursive: true })
  writeFileSync(join(root, cover.dir, 'okladka.png'), createPng(1600, 1200, cover.pixelAt))
}

console.log('Wygenerowano trzy okładki editorialne 1600×1200.')
