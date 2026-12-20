export function readReleaseId(): string {
  return process.env.RELEASE_ID?.trim() || 'local'
}
