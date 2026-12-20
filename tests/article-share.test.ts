import { describe, expect, it, vi } from 'vitest'
import {
  clipboardWriteAvailable,
  copyArticleUrl,
  navigatorShareAvailable,
  shareArticleUrl,
} from '../src/features/articles/article-share.ts'

describe('article-share', () => {
  it('wykrywa dostępność Web Share i schowka', () => {
    expect(navigatorShareAvailable({ share: vi.fn() })).toBe(true)
    expect(navigatorShareAvailable({})).toBe(false)
    expect(clipboardWriteAvailable({ clipboard: { writeText: vi.fn() } })).toBe(true)
    expect(clipboardWriteAvailable({})).toBe(false)
  })

  it('kopiuje adres po rozwiązaniu writeText', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const nav = { clipboard: { writeText } }
    await expect(copyArticleUrl('https://example.test/artykuly/slug', nav)).resolves.toBe('copied')
    expect(writeText).toHaveBeenCalledWith('https://example.test/artykuly/slug')
  })

  it('zwraca failed lub unavailable przy błędzie schowka', async () => {
    const nav = {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    }
    await expect(copyArticleUrl('https://example.test/x', nav)).resolves.toBe('failed')
    await expect(copyArticleUrl('https://example.test/x', {})).resolves.toBe('unavailable')
  })

  it('traktuje AbortError jako anulowanie panelu', async () => {
    const abort = new DOMException('cancelled', 'AbortError')
    const nav = { share: vi.fn().mockRejectedValue(abort) }
    await expect(shareArticleUrl('https://example.test/x', 'Tytuł', nav)).resolves.toBe('aborted')
  })

  it('zwraca shared po udanym panelu systemowym', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const nav = { share }
    await expect(shareArticleUrl('https://example.test/x', 'Tytuł', nav)).resolves.toBe('shared')
    expect(share).toHaveBeenCalledWith({ url: 'https://example.test/x', title: 'Tytuł' })
  })
})
