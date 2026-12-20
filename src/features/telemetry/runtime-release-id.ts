/** Id wydania uzupełniane po stronie serwera (N13). */
export function readRuntimeReleaseId(): string {
  const configured = process.env.RELEASE_ID?.trim()
  if (configured) return configured
  const sha = process.env.VERCEL_GIT_COMMIT_SHA?.trim()
  if (sha) return sha.slice(0, 7)
  return 'local'
}
