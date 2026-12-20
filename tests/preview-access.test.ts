import { afterEach, describe, expect, it } from 'vitest'
import { checkPreviewAccess } from '../src/features/content/preview-access.server.ts'

describe('dostęp do podglądu autora', () => {
  const previousEnv = process.env.APP_ENV
  const previousToken = process.env.PREVIEW_ACCESS_TOKEN

  afterEach(() => {
    if (previousEnv === undefined) delete process.env.APP_ENV
    else process.env.APP_ENV = previousEnv
    if (previousToken === undefined) delete process.env.PREVIEW_ACCESS_TOKEN
    else process.env.PREVIEW_ACCESS_TOKEN = previousToken
  })

  it('zezwala wyłącznie przy jawnej wartości APP_ENV=local', () => {
    process.env.APP_ENV = 'local'
    delete process.env.PREVIEW_ACCESS_TOKEN
    expect(checkPreviewAccess(new Headers()).allowed).toBe(true)
  })

  it('odrzuca, gdy APP_ENV nie jest ustawione', () => {
    delete process.env.APP_ENV
    delete process.env.PREVIEW_ACCESS_TOKEN
    expect(checkPreviewAccess(new Headers()).allowed).toBe(false)
  })

  it('odrzuca nieznane APP_ENV bez tokenu', () => {
    process.env.APP_ENV = 'staging'
    delete process.env.PREVIEW_ACCESS_TOKEN
    expect(checkPreviewAccess(new Headers()).allowed).toBe(false)
  })

  it('odrzuca preview i production bez skonfigurowanego sekretu', () => {
    delete process.env.PREVIEW_ACCESS_TOKEN
    for (const env of ['preview', 'production'] as const) {
      process.env.APP_ENV = env
      expect(checkPreviewAccess(new Headers()).allowed).toBe(false)
      expect(checkPreviewAccess(new Headers({ 'x-preview-access': 'sekret' })).allowed).toBe(false)
    }
  })

  it('odrzuca błędny token i akceptuje poprawny przy stałej długości', () => {
    process.env.APP_ENV = 'production'
    process.env.PREVIEW_ACCESS_TOKEN = 'sekret-testowy-2026'
    expect(checkPreviewAccess(new Headers({ 'x-preview-access': 'zly-sekret-test' })).allowed).toBe(
      false,
    )
    expect(
      checkPreviewAccess(new Headers({ 'x-preview-access': 'sekret-testowy-2026' })).allowed,
    ).toBe(true)
    expect(
      checkPreviewAccess(new Headers({ authorization: 'Bearer sekret-testowy-2026' })).allowed,
    ).toBe(true)
  })
})
