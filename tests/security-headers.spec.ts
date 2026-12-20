import { test, expect } from '@playwright/test'
import {
  SECURITY_HEADER_NAMES,
  buildContentSecurityPolicy,
  securityHeadersAsRecord,
} from '../scripts/security-headers.mjs'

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

test.describe('US28 · CSP i hydracja (AC28-B / N19)', () => {
  test.use({ javaScriptEnabled: true })

  test('strona główna: zero naruszeń CSP, brak błędów strony, menu i motyw działają', async ({
    page,
  }) => {
    const cspViolations: string[] = []
    const pageErrors: string[] = []

    page.on('console', (msg) => {
      const text = msg.text()
      if (
        msg.type() === 'error' &&
        (/Content Security Policy/i.test(text) || /Refused to execute|Refused to load/i.test(text))
      ) {
        cspViolations.push(text)
      }
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.setViewportSize({ width: 390, height: 820 })
    await page.goto('/')
    await expect(page.locator('html.js')).toBeAttached()

    const theme = page.getByRole('button', { name: /Włącz tryb (jasny|ciemny)/ })
    const beforeTheme = await theme.getAttribute('aria-label')
    await theme.click()
    await expect(theme).not.toHaveAttribute('aria-label', beforeTheme ?? '')

    await page.getByRole('button', { name: 'Otwórz menu' }).click()
    await expect(page.getByRole('button', { name: 'Zamknij menu' })).toBeVisible()

    expect(cspViolations).toEqual([])
    expect(pageErrors).toEqual([])
  })
})

function normalizeHeaders(raw: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.toLowerCase(), value]))
}

function assertHeaderValues(headers: Record<string, string>) {
  const csp = headers['content-security-policy'] ?? ''
  expect(csp).toBe(buildContentSecurityPolicy('non-production'))
  expect(csp).toMatch(/script-src 'self' 'unsafe-inline'(;|$)/)
  expect(csp).not.toContain('unsafe-eval')
  expect(csp).not.toMatch(/script-src[^;]*https?:/)
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['permissions-policy']).toContain('camera=()')
}
