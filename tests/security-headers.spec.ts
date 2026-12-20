import { test, expect } from '@playwright/test'
import { SECURITY_HEADER_NAMES, securityHeadersAsRecord } from '../scripts/security-headers.mjs'

const PREVIEW_TOKEN = process.env.PREVIEW_ACCESS_TOKEN ?? 'playwright-preview-token'

const expected = securityHeadersAsRecord('non-production')

test.describe('US28 · Nagłówki bezpieczeństwa HTTP (AC28-B / N19)', () => {
  test('strona główna zwraca wymagane nagłówki', async ({ request }) => {
    const response = await request.get('/')
    expect(response.status()).toBe(200)
    const headers = normalizeHeaders(response.headers())
    for (const name of SECURITY_HEADER_NAMES.filter((n) => n !== 'Strict-Transport-Security')) {
      expect(headers[name.toLowerCase()], name).toBeTruthy()
    }
    expect(headers['x-robots-tag']).toBe('noindex, nofollow')
    assertHeaderValues(headers)
  })

  test('publiczny artykuł i RSS mają spójne nagłówki', async ({ request }) => {
    for (const path of ['/artykuly/publikacja-alfa', '/rss.xml']) {
      const response = await request.get(path)
      expect(response.status()).toBe(200)
      const headers = normalizeHeaders(response.headers())
      expect(headers['content-security-policy']).toBe(expected['Content-Security-Policy'])
      expect(headers['x-content-type-options']).toBe('nosniff')
    }
  })

  test('401 podglądu bez tokenu nadal ma nagłówki bezpieczeństwa', async ({ request }) => {
    const response = await request.get('/podglad/artykuly/testowy-szkic')
    expect(response.status()).toBe(401)
    const headers = normalizeHeaders(response.headers())
    expect(headers['content-security-policy']).toBeTruthy()
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['x-robots-tag']).toBe('noindex, nofollow')
  })

  test('chroniony podgląd z tokenem zachowuje CSP i noindex', async ({ request }) => {
    const response = await request.get('/podglad/artykuly/testowy-szkic', {
      headers: { 'x-preview-access': PREVIEW_TOKEN },
    })
    expect(response.status()).toBe(200)
    const headers = normalizeHeaders(response.headers())
    assertHeaderValues(headers)
  })
})

function normalizeHeaders(raw: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.toLowerCase(), value]))
}

function assertHeaderValues(headers: Record<string, string>) {
  expect(headers['content-security-policy']).toMatch(/script-src 'self'(;|$)/)
  expect(headers['content-security-policy']).not.toMatch(/script-src[^;]*unsafe-inline/)
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['permissions-policy']).toContain('camera=()')
}
