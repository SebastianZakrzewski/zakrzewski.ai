/**
 * Wspólne nagłówki HTTP dla next.config i testów US28 (N19).
 * Inline bootstrap motywu w layout + skrypty flight Next.js (self.__next_f) wymagają 'unsafe-inline'.
 */

export const SECURITY_HEADER_NAMES = [
  'Content-Security-Policy',
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'X-Frame-Options',
]

/** @param {'production' | 'non-production'} [kind] */
export function buildContentSecurityPolicy(kind = resolveDeploymentKind()) {
  const parts = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ]
  if (kind === 'production') {
    parts.push('upgrade-insecure-requests')
  }
  return parts.join('; ')
}

/** @param {'production' | 'non-production'} [kind] */
export function deploymentKind(kind = resolveDeploymentKind()) {
  return kind
}

export function resolveDeploymentKind() {
  const appEnv = process.env.APP_ENV
  const vercelEnv = process.env.VERCEL_ENV
  if (appEnv === 'production' || vercelEnv === 'production') return 'production'
  return 'non-production'
}

/** @param {'production' | 'non-production'} [kind] */
export function buildSecurityHeaders(kind = resolveDeploymentKind()) {
  /** @type {{ key: string, value: string }[]} */
  const headers = [
    { key: 'Content-Security-Policy', value: buildContentSecurityPolicy(kind) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
    },
    { key: 'X-Frame-Options', value: 'DENY' },
  ]

  if (kind !== 'production') {
    headers.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' })
  }

  if (kind === 'production' || process.env.VERCEL === '1') {
    headers.push({
      key: 'Strict-Transport-Security',
      value: 'max-age=63072000; includeSubDomains; preload',
    })
  }

  return headers
}

export function securityHeadersAsRecord(kind = resolveDeploymentKind()) {
  return Object.fromEntries(buildSecurityHeaders(kind).map(({ key, value }) => [key, value]))
}
