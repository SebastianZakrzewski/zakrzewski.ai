import { readFileSync } from 'node:fs'

export type ImageDimensions = {
  width: number
  height: number
  kind: 'png' | 'webp' | 'svg'
}

function readUInt32BE(buffer: Buffer, offset: number): number {
  return buffer.readUInt32BE(offset)
}

export function readPngDimensions(buffer: Buffer): ImageDimensions | undefined {
  if (buffer.length < 24) return undefined
  const signature = buffer.subarray(0, 8)
  if (signature.compare(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) !== 0) {
    return undefined
  }
  const chunkType = buffer.subarray(12, 16).toString('ascii')
  if (chunkType !== 'IHDR') return undefined
  const width = readUInt32BE(buffer, 16)
  const height = readUInt32BE(buffer, 20)
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return undefined
  }
  return { width, height, kind: 'png' }
}

export function readWebpDimensions(buffer: Buffer): ImageDimensions | undefined {
  if (buffer.length < 30) return undefined
  if (buffer.subarray(0, 4).toString('ascii') !== 'RIFF') return undefined
  if (buffer.subarray(8, 12).toString('ascii') !== 'WEBP') return undefined

  const chunkHeader = 12
  const fourCc = buffer.subarray(chunkHeader, chunkHeader + 4).toString('ascii')

  // Chunk payload starts after the 4-byte FourCC and 4-byte size.
  const payload = chunkHeader + 8

  if (fourCc === 'VP8X' && buffer.length >= payload + 10) {
    const width = 1 + buffer.readUIntLE(payload + 4, 3)
    const height = 1 + buffer.readUIntLE(payload + 7, 3)
    return { width, height, kind: 'webp' }
  }

  if (fourCc === 'VP8 ' && buffer.length >= payload + 10) {
    if (
      buffer[payload + 3] !== 0x9d ||
      buffer[payload + 4] !== 0x01 ||
      buffer[payload + 5] !== 0x2a
    ) {
      return undefined
    }
    const width = buffer.readUInt16LE(payload + 6) & 0x3fff
    const height = buffer.readUInt16LE(payload + 8) & 0x3fff
    if (width <= 0 || height <= 0) return undefined
    return { width, height, kind: 'webp' }
  }

  if (fourCc === 'VP8L' && buffer.length >= payload + 5) {
    if (buffer[payload] !== 0x2f) return undefined
    const bits = buffer.readUInt32LE(payload + 1)
    const width = (bits & 0x3fff) + 1
    const height = ((bits >> 14) & 0x3fff) + 1
    return { width, height, kind: 'webp' }
  }

  return undefined
}

function parseSvgLength(value: string | undefined): number | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  const match = /^(\d+(?:\.\d+)?)/.exec(trimmed)
  if (!match) return undefined
  const parsed = Number(match[1])
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

export function readSvgDimensions(buffer: Buffer): ImageDimensions | undefined {
  const text = buffer.toString('utf8')
  const openTag = /<svg\b[^>]*>/i.exec(text)?.[0]
  if (!openTag) return undefined

  const widthAttr = /\bwidth=["']([^"']+)["']/i.exec(openTag)?.[1]
  const heightAttr = /\bheight=["']([^"']+)["']/i.exec(openTag)?.[1]
  const width = parseSvgLength(widthAttr)
  const height = parseSvgLength(heightAttr)
  if (width && height) {
    return { width, height, kind: 'svg' }
  }

  const viewBox = /\bviewBox=["']([^"']+)["']/i.exec(openTag)?.[1]
  if (viewBox) {
    const parts = viewBox
      .trim()
      .split(/[\s,]+/)
      .map((part) => Number(part))
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
      const [, , vbWidth, vbHeight] = parts
      if (vbWidth > 0 && vbHeight > 0) {
        return { width: vbWidth, height: vbHeight, kind: 'svg' }
      }
    }
  }

  return undefined
}

export function readImageDimensionsFromBuffer(buffer: Buffer): ImageDimensions | undefined {
  return readPngDimensions(buffer) ?? readWebpDimensions(buffer) ?? readSvgDimensions(buffer)
}

export function readImageDimensionsFromFile(path: string): ImageDimensions {
  const buffer = readFileSync(path)
  const dimensions = readImageDimensionsFromBuffer(buffer)
  if (!dimensions) {
    throw new Error(`Nie można odczytać wymiarów obrazu: ${path}`)
  }
  return dimensions
}
