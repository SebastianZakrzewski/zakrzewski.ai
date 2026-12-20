import { timingSafeEqual } from 'node:crypto'

export type PreviewAccessResult =
  { allowed: true } | { allowed: false; reason: 'preview-forbidden' }

function previewTokenMatches(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided, 'utf8')
  const expectedBuffer = Buffer.from(expected, 'utf8')
  if (providedBuffer.length !== expectedBuffer.length) return false
  return timingSafeEqual(providedBuffer, expectedBuffer)
}

function readPreviewToken(headers: Headers): string | undefined {
  const headerToken = headers.get('x-preview-access')?.trim()
  if (headerToken) return headerToken
  const auth = headers.get('authorization')
  if (auth?.startsWith('Bearer ')) return auth.slice('Bearer '.length).trim()
  return undefined
}

export function checkPreviewAccess(headers: Headers): PreviewAccessResult {
  const appEnv = process.env.APP_ENV
  if (appEnv === 'local') return { allowed: true }

  const expected = process.env.PREVIEW_ACCESS_TOKEN?.trim()
  if (!expected) return { allowed: false, reason: 'preview-forbidden' }

  const provided = readPreviewToken(headers)
  if (provided && previewTokenMatches(provided, expected)) return { allowed: true }
  return { allowed: false, reason: 'preview-forbidden' }
}
