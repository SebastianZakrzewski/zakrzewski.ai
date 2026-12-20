import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = process.cwd()
const CLIENT_ENV_ALLOWLIST = new Set(['NODE_ENV', 'NEXT_RUNTIME'])

/** @type {string[]} */
const issues = []

function rel(path) {
  return relative(ROOT, path)
}

function walk(dir, files = []) {
  if (!existsSync(dir)) return files
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === '.git') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, files)
    else files.push(path)
  }
  return files
}

function checkEnvExample() {
  const path = join(ROOT, '.env.example')
  const text = readFileSync(path, 'utf8')
  const banned = [
    /PREVIEW_ACCESS_TOKEN=(?!ustaw-przy|#)/i,
    /sk_(live|prod|test)_[A-Za-z0-9]+/,
    /AKIA[0-9A-Z]{16}/,
    /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
  ]
  for (const pattern of banned) {
    if (pattern.test(text)) {
      issues.push(
        `${rel(path)}: przykładowa konfiguracja zawiera wartość wyglądającą jak poświadczenie produkcyjne`,
      )
    }
  }
  if (/password\s*=\s*[^#\s]/i.test(text) && !/localhost/i.test(text)) {
    issues.push(`${rel(path)}: nie używaj haseł poza komentarzem w .env.example`)
  }
}

function checkWorkflows() {
  const dir = join(ROOT, '.github/workflows')
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.yml') && !name.endsWith('.yaml')) continue
    const path = join(dir, name)
    const text = readFileSync(path, 'utf8')
    if (/pull_request_target\s*:/m.test(text)) {
      issues.push(`${rel(path)}: workflow używa pull_request_target (ryzyko eskalacji uprawnień)`)
    }
    if (/permissions\s*:\s*\n\s*contents\s*:\s*write/m.test(text)) {
      issues.push(`${rel(path)}: workflow żąda contents: write zamiast minimalnych uprawnień`)
    }
    if (!/permissions\s*:/m.test(text)) {
      issues.push(`${rel(path)}: brak jawnych permissions (wymagane contents: read)`)
    } else if (!/contents\s*:\s*read/m.test(text)) {
      issues.push(`${rel(path)}: oczekiwano permissions.contents: read`)
    }
    if (/secrets\.(?!GITHUB_TOKEN)/i.test(text) && /echo|printenv|curl/i.test(text)) {
      issues.push(`${rel(path)}: podejrzane ujawnienie secrets w logach workflow`)
    }
  }
}

function checkHardcodedSecrets() {
  const secretPatterns = [
    { rule: 'klucz API Stripe', pattern: /sk_(live|prod)_[A-Za-z0-9]{10,}/ },
    { rule: 'klucz AWS', pattern: /AKIA[0-9A-Z]{16}/ },
    { rule: 'klucz prywatny PEM', pattern: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/ },
    {
      rule: 'token podglądu w kodzie źródłowym',
      pattern: /^\s*PREVIEW_ACCESS_TOKEN\s*=\s*['"][^'"]{8,}['"]/m,
    },
  ]
  const scanRoots = ['src', 'scripts', 'tests', 'public'].map((d) => join(ROOT, d))
  for (const extra of process.env.CHECK_SECURITY_EXTRA_SCAN_DIRS?.split(':').filter(Boolean) ??
    []) {
    scanRoots.push(extra)
  }
  for (const root of scanRoots) {
    for (const file of walk(root)) {
      if (file.endsWith('.webp') || file.endsWith('.png') || file.endsWith('.jpg')) continue
      const text = readFileSync(file, 'utf8')
      for (const { rule, pattern } of secretPatterns) {
        if (pattern.test(text)) {
          issues.push(`${rel(file)}: możliwy wpisany sekret (${rule})`)
        }
      }
    }
  }
}

function checkClientEnvExposure() {
  for (const file of walk(join(ROOT, 'src'))) {
    if (!file.endsWith('.tsx') && !file.endsWith('.ts')) continue
    const text = readFileSync(file, 'utf8')
    if (!text.includes("'use client'") && !text.includes('"use client"')) continue
    const envRefs = [...text.matchAll(/process\.env\.([A-Z0-9_]+)/g)].map((m) => m[1])
    for (const name of envRefs) {
      if (!CLIENT_ENV_ALLOWLIST.has(name)) {
        issues.push(
          `${rel(file)}: komponent klienta odwołuje się do process.env.${name} (ryzyko wycieku poświadczeń)`,
        )
      }
    }
  }
}

function checkPreviewIsolation() {
  const serverOnlySecrets = ['PREVIEW_ACCESS_TOKEN']
  for (const file of walk(join(ROOT, 'src'))) {
    if (!file.includes('generated')) continue
    if (!file.endsWith('.ts') && !file.endsWith('.js')) continue
    const text = readFileSync(file, 'utf8')
    for (const secret of serverOnlySecrets) {
      if (text.includes(secret)) {
        issues.push(`${rel(file)}: wygenerowany plik zawiera nazwę sekretu ${secret}`)
      }
    }
  }
}

checkEnvExample()
checkWorkflows()
checkHardcodedSecrets()
checkClientEnvExposure()
checkPreviewIsolation()

if (issues.length > 0) {
  console.error('Kontrola bezpieczeństwa: BŁĄD')
  for (const issue of issues) console.error(`- ${issue}`)
  process.exit(1)
}

console.log('Kontrola bezpieczeństwa: OK')
