export function siteUrl(): string {
  return process.env.SITE_URL ?? 'http://127.0.0.1:3199'
}

export function absoluteUrl(path: string): string {
  const base = siteUrl().replace(/\/$/, '')
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalized}`
}
