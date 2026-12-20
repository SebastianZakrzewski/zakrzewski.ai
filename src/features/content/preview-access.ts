export type PreviewAccessResult =
  { allowed: true } | { allowed: false; reason: 'preview-forbidden' }

export function checkPreviewAccess(headers: Headers): PreviewAccessResult {
  const appEnv = process.env.APP_ENV ?? 'local'
  if (appEnv === 'local') return { allowed: true }

  const expected = process.env.PREVIEW_ACCESS_TOKEN?.trim()
  if (!expected) return { allowed: false, reason: 'preview-forbidden' }

  const headerToken = headers.get('x-preview-access')?.trim()
  const auth = headers.get('authorization')
  const bearer = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : undefined
  const provided = headerToken || bearer

  if (provided && provided === expected) return { allowed: true }
  return { allowed: false, reason: 'preview-forbidden' }
}
