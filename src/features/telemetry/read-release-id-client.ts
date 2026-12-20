'use client'

export function readReleaseIdFromDocument(): string {
  if (typeof document === 'undefined') return 'local'
  return document.querySelector('meta[name="zakrz-release-id"]')?.getAttribute('content') ?? 'local'
}
