import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import {
  SECURITY_HEADER_NAMES,
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  deploymentKind,
  resolveDeploymentKind,
  securityHeadersAsRecord,
} from '../scripts/security-headers.mjs'

describe('US28 · Kontrola zmiany', () => {
  it('AC28-B: konfiguracja nagłówków zawiera CSP, HSTS (produkcja/Vercel), polityki i frame denial', () => {
    const previewHeaders = securityHeadersAsRecord('non-production')
    for (const name of SECURITY_HEADER_NAMES.filter((n) => n !== 'Strict-Transport-Security')) {
      expect(previewHeaders[name], name).toBeTruthy()
    }
    expect(previewHeaders['Strict-Transport-Security']).toBeUndefined()
    expect(previewHeaders['Content-Security-Policy']).toMatch(
      /script-src 'self' 'unsafe-inline'(;|$)/,
    )
    expect(previewHeaders['Content-Security-Policy']).not.toContain('unsafe-eval')
    expect(previewHeaders['Content-Security-Policy']).toContain("style-src 'self' 'unsafe-inline'")
    expect(previewHeaders['Content-Security-Policy']).toContain("frame-ancestors 'none'")
    expect(previewHeaders['X-Frame-Options']).toBe('DENY')
    expect(previewHeaders['X-Robots-Tag']).toBe('noindex, nofollow')

    const productionCsp = buildContentSecurityPolicy('production')
    expect(productionCsp).toContain('upgrade-insecure-requests')
    expect(productionCsp).toContain("img-src 'self' data:")
    expect(productionCsp).not.toContain('blob:')

    const production = securityHeadersAsRecord('production')
    expect(production['Content-Security-Policy']).toBe(productionCsp)
    expect(production['Strict-Transport-Security']).toMatch(/max-age=\d+/)
    expect(production['X-Robots-Tag']).toBeUndefined()
    expect(deploymentKind('production')).toBe('production')
    expect(deploymentKind('non-production')).toBe('non-production')
  })

  it('AC28-B: next.config korzysta ze wspólnego modułu nagłówków', () => {
    const nextConfig = readFileSync(join(process.cwd(), 'next.config.mjs'), 'utf8')
    expect(nextConfig).toContain('buildSecurityHeaders')
    expect(nextConfig).toContain('./scripts/security-headers.mjs')
  })

  it('AC28-B: check-security odrzuca syntetyczny wzorzec sekretu w dodatkowym katalogu', () => {
    const dir = mkdtempSync(join(tmpdir(), 'us28-secret-scan-'))
    try {
      const fakeAwsKey = ['AK', 'IA', '1234567890ABCDEF'].join('')
      writeFileSync(join(dir, 'leak.ts'), `export const token = "${fakeAwsKey}"\n`)
      const result = spawnSync(process.execPath, ['scripts/check-security.mjs'], {
        cwd: process.cwd(),
        encoding: 'utf8',
        env: { ...process.env, CHECK_SECURITY_EXTRA_SCAN_DIRS: dir },
      })
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Kontrola bezpieczeństwa: BŁĄD')
      expect(result.stderr).toMatch(/klucz AWS|możliwy wpisany sekret/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('AC28-B: skrypt check-security przechodzi na czystym repozytorium', () => {
    const result = spawnSync(process.execPath, ['scripts/check-security.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    })
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('Kontrola bezpieczeństwa: OK')
  })

  it('AC28-N: verify-ac28-negative-mdx zatrzymuje wadliwe metadane z plikiem i regułą', () => {
    const result = spawnSync(process.execPath, ['scripts/verify-ac28-negative-mdx.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, CONTENT_TODAY: '2026-12-20' },
    })
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('AC28-N')
  })

  it('AC28-P: workflow CI wymaga minimalnych uprawnień i pełnych bramek jakości', () => {
    const workflow = readFileSync(join(process.cwd(), '.github/workflows/checks.yml'), 'utf8')
    expect(workflow).toMatch(/permissions:\s*\n\s*contents:\s*read/)
    expect(workflow).toContain('npm ci')
    expect(workflow).toContain('npm run check')
    expect(workflow).toContain('npm run build')
    expect(workflow).toContain('npm run test:release')
    expect(workflow).toContain('npm audit --omit=dev')
    expect(workflow).not.toContain('pull_request_target')
    expect(workflow).not.toContain('vercel deploy')
  })

  it('AC28-B: izolacja podglądu — token nie trafia do komponentów klienta', () => {
    const srcFiles = walk(join(process.cwd(), 'src'))
    for (const file of srcFiles) {
      if (!file.endsWith('.tsx')) continue
      const text = readFileSync(file, 'utf8')
      if (!text.includes('use client')) continue
      expect(text).not.toMatch(/PREVIEW_ACCESS_TOKEN/)
    }
  })
})

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, files)
    else files.push(path)
  }
  return files
}

describe('resolveDeploymentKind', () => {
  it('traktuje VERCEL_ENV=production jako produkcję', () => {
    const prevApp = process.env.APP_ENV
    const prevVercel = process.env.VERCEL_ENV
    try {
      delete process.env.APP_ENV
      process.env.VERCEL_ENV = 'production'
      expect(resolveDeploymentKind()).toBe('production')
      expect(buildSecurityHeaders().some((h) => h.key === 'X-Robots-Tag')).toBe(false)
    } finally {
      if (prevApp === undefined) delete process.env.APP_ENV
      else process.env.APP_ENV = prevApp
      if (prevVercel === undefined) delete process.env.VERCEL_ENV
      else process.env.VERCEL_ENV = prevVercel
    }
  })
})
