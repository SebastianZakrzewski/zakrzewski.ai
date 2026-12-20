import { describe, expect, it } from 'vitest'
import { checkPreviewAccess } from '../src/features/content/preview-access.ts'

describe('dostęp do podglądu autora', () => {
  it('zezwala w środowisku lokalnym', () => {
    const previous = process.env.APP_ENV
    process.env.APP_ENV = 'local'
    expect(checkPreviewAccess(new Headers()).allowed).toBe(true)
    process.env.APP_ENV = previous
  })

  it('wymaga tokenu poza lokalem', () => {
    const previousEnv = process.env.APP_ENV
    const previousToken = process.env.PREVIEW_ACCESS_TOKEN
    process.env.APP_ENV = 'preview'
    process.env.PREVIEW_ACCESS_TOKEN = 'sekret-testowy'
    expect(checkPreviewAccess(new Headers()).allowed).toBe(false)
    expect(checkPreviewAccess(new Headers({ 'x-preview-access': 'sekret-testowy' })).allowed).toBe(
      true,
    )
    process.env.APP_ENV = previousEnv
    process.env.PREVIEW_ACCESS_TOKEN = previousToken
  })
})
