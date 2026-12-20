import { describe, expect, it } from 'vitest'
import { spotlightOptionId } from '../src/features/search/spotlight-option-id.ts'

describe('US22 spotlight helpers', () => {
  it('spotlightOptionId tworzy stabilny identyfikator opcji', () => {
    expect(spotlightOptionId('list-1', 'publikacja-alfa')).toBe('list-1-option-publikacja-alfa')
  })
})
