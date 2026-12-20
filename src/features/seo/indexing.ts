import type { Metadata } from 'next'

export function allowsSearchIndexing(): boolean {
  const appEnv = process.env.APP_ENV
  const vercelEnv = process.env.VERCEL_ENV
  return appEnv === 'production' || vercelEnv === 'production'
}

export function defaultRobots(): NonNullable<Metadata['robots']> {
  if (allowsSearchIndexing()) {
    return { index: true, follow: true }
  }
  return { index: false, follow: false }
}
