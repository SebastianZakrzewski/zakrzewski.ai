import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

/**
 * @param {string} cwd
 * @param {string[]} args
 */
function runGit(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} nie powiodło się: ${result.stderr || result.stdout}`)
  }
  return result.stdout
}

/**
 * @param {string} repoDir
 * @param {string} relativePath
 * @param {string} brokenMarker
 */
export function isGitRedeployAllowed(repoDir, relativePath, brokenMarker) {
  const content = readFileSync(join(repoDir, relativePath), 'utf8')
  return !content.includes(brokenMarker)
}

/**
 * Ćwiczenie bramki Git: deploy B bez poprawki blokuje redeploy; commit naprawczy odblokowuje.
 *
 * @param {{
 *   relativePath: string,
 *   baselineContent: string,
 *   brokenContent: string,
 *   fixedContent: string,
 *   brokenMarker: string,
 * }} params
 */
export function exerciseGitRedeployGate(params) {
  const repoDir = mkdtempSync(join(tmpdir(), 'us29-git-gate-'))
  const filePath = join(repoDir, params.relativePath)
  mkdirSync(dirname(filePath), { recursive: true })

  try {
    runGit(repoDir, ['init', '-b', 'main'])
    runGit(repoDir, ['config', 'user.email', 'us29-drill@zakrzewski.ai'])
    runGit(repoDir, ['config', 'user.name', 'US29 Drill'])

    writeFileSync(filePath, params.baselineContent, 'utf8')
    runGit(repoDir, ['add', '.'])
    runGit(repoDir, ['commit', '-m', 'release-a'])

    writeFileSync(filePath, params.brokenContent, 'utf8')
    runGit(repoDir, ['add', '.'])
    runGit(repoDir, ['commit', '-m', 'deploy-release-b'])

    const blockedWithoutFix = !isGitRedeployAllowed(
      repoDir,
      params.relativePath,
      params.brokenMarker,
    )

    writeFileSync(filePath, params.fixedContent, 'utf8')
    runGit(repoDir, ['add', '.'])
    runGit(repoDir, ['commit', '-m', 'fix: usun przyczyne wydania B'])

    const allowedAfterFix = isGitRedeployAllowed(repoDir, params.relativePath, params.brokenMarker)

    return {
      blockedWithoutFix,
      allowedAfterFix,
      ok: blockedWithoutFix && allowedAfterFix,
    }
  } finally {
    rmSync(repoDir, { recursive: true, force: true })
  }
}
