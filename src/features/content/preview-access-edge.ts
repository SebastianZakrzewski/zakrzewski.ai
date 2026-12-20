export type PreviewAccessResult =
  { allowed: true } | { allowed: false; reason: 'preview-forbidden' }

function previewTokenMatches(provided: string, expected: string): boolean {
  if (provided.length !== expected.length) return false
  let mismatch = 0
  for (let index = 0; index < provided.length; index += 1) {
    mismatch |= provided.charCodeAt(index) ^ expected.charCodeAt(index)
  }
  return mismatch === 0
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
