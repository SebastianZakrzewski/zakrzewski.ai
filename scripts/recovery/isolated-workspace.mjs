import { createServer } from 'node:net'
import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

/**
 * @returns {Promise<number>}
 */
export function reserveFreePort() {
  return new Promise((resolvePromise, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : 0
      probe.close((error) => {
        if (error) reject(error)
        else resolvePromise(port)
      })
    })
  })
}

const COPY_ENTRIES = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'next.config.mjs',
  'eslint.config.mjs',
  '.prettierrc',
  '.prettierignore',
  '.nvmrc',
  'src',
  'scripts',
  'assets',
  'public/images',
  'tests/fixtures',
  'ops',
]

/**
 * @param {string} repoRoot
 * @param {string} [parentDir]
 */
export function createIsolatedWorkspace(repoRoot, parentDir) {
  const root = resolve(repoRoot)
  const base = parentDir ?? mkdtempSync(join(tmpdir(), 'us29-workspace-'))
  const workDir = join(base, 'repo')
  mkdirSync(workDir, { recursive: true })

  for (const entry of COPY_ENTRIES) {
    const source = join(root, entry)
    if (!existsSync(source)) {
      throw new Error(`Brakuje wymaganego pliku lub katalogu do workspace: ${entry}`)
    }
    const target = join(workDir, entry)
    cpSync(source, target, { recursive: true })
  }

  const postsDir = join(workDir, 'content', 'posts')
  mkdirSync(postsDir, { recursive: true })
  writeFileSync(join(postsDir, '.gitkeep'), '', 'utf8')

  return { workDir, base }
}

/**
 * @param {string} workDir
 * @param {string} fixturesRelative posts dir source inside workDir
 * @param {string} [destRelative]
 */
export function seedPostsFromFixtures(workDir, fixturesRelative, destRelative = 'content/posts') {
  const source = join(workDir, fixturesRelative)
  if (!existsSync(source)) {
    throw new Error(`Brakuje zestawu wpisów: ${fixturesRelative}`)
  }
  return seedPostsFromPath(workDir, source, destRelative)
}

/**
 * @param {string} workDir
 * @param {string} sourcePostsDir absolute or relative path to posts tree
 * @param {string} [destRelative]
 */
export function seedPostsFromPath(workDir, sourcePostsDir, destRelative = 'content/posts') {
  const source = resolve(workDir, sourcePostsDir)
  if (!existsSync(source)) {
    throw new Error(`Brakuje katalogu wpisów: ${sourcePostsDir}`)
  }
  const dest = join(workDir, destRelative)
  cpSync(source, dest, { recursive: true })
  return dest
}

/**
 * @param {string} workDir
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [extraEnv]
 */
export function runNpmScript(workDir, args, extraEnv = {}) {
  const result = spawnSync('npm', args, {
    cwd: workDir,
    env: { ...process.env, ...extraEnv },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (result.status !== 0) {
    throw new Error(
      `npm ${args.join(' ')} nie powiodło się (${result.status}): ${result.stderr || result.stdout}`,
    )
  }
  return result
}

/**
 * @param {string} workDir
 */
function resolveNextCliPath(workDir) {
  const candidates = [
    join(workDir, 'node_modules', 'next', 'dist', 'bin', 'next'),
    join(workDir, 'node_modules', '.bin', 'next'),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(`Nie znaleziono CLI Next.js w workspace: ${workDir}`)
}

/**
 * @param {import('node:child_process').ChildProcess} child
 */
async function terminateProcessTree(child) {
  if (child.exitCode !== null) return
  const pid = child.pid
  if (!pid) return

  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        process.kill(-pid, 'SIGKILL')
      } catch {
        try {
          child.kill('SIGKILL')
        } catch {
          // already gone
        }
      }
      resolve(undefined)
    }, 3000)

    const finish = () => {
      clearTimeout(timer)
      resolve(undefined)
    }
    child.once('exit', finish)
    child.once('close', finish)

    try {
      process.kill(-pid, 'SIGTERM')
    } catch {
      try {
        child.kill('SIGTERM')
      } catch {
        finish()
      }
    }
  })
}

/**
 * @param {string} workDir
 * @param {number} port
 * @param {NodeJS.ProcessEnv} extraEnv
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export async function startNextServer(workDir, port, extraEnv) {
  const { spawn } = await import('node:child_process')
  const nextCli = resolveNextCliPath(workDir)
  const env = {
    ...process.env,
    ...extraEnv,
    SITE_URL: `http://127.0.0.1:${port}`,
  }
  const child = spawn(
    process.execPath,
    [nextCli, 'start', '--hostname', '127.0.0.1', '--port', String(port)],
    {
      cwd: workDir,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  child.unref()

  const url = `http://127.0.0.1:${port}`
  await waitForHttp(url, child, 120_000)

  return {
    url,
    async close() {
      await terminateProcessTree(child)
    },
  }
}

/**
 * @param {string} url
 * @param {import('node:child_process').ChildProcess} child
 * @param {number} timeoutMs
 */
async function waitForHttp(url, child, timeoutMs) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`Serwer Next zakończył się przed startem (kod ${child.exitCode})`)
    }
    try {
      const response = await fetch(url)
      if (response.ok || response.status < 500) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Serwer Next nie odpowiedział w ${timeoutMs} ms na ${url}`)
}
