import { expect, test } from '@playwright/test'
import { postHref } from '../src/features/content/post-href.ts'

test.use({ javaScriptEnabled: true })

const ALFA_SLUG = 'publikacja-alfa'
const ALFA_TITLE = 'Pierwsza publikacja wyjatekxspotlight8731'

const VIEWPORTS = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1200, height: 900 },
  { width: 1440, height: 900 },
] as const

function canonicalArticleUrl(slug: string): string {
  return `http://127.0.0.1:3199${postHref(slug)}`
}

test.describe('US15 · Udostępnianie', () => {
  test('AC15-P: Kopiuj link zapisuje kanoniczny adres i potwierdza dopiero po zapisie', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: true,
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
      let resolveWrite: (() => void) | undefined
      const writePending = new Promise<void>((resolve) => {
        resolveWrite = resolve
      })
      navigator.clipboard.writeText = (text: string) => {
        ;(window as unknown as { __clipboardText?: string }).__clipboardText = text
        return writePending
      }
      ;(window as unknown as { __resolveClipboardWrite?: () => void }).__resolveClipboardWrite =
        () => resolveWrite?.()
    })

    const page = await context.newPage()
    const expectedUrl = canonicalArticleUrl(ALFA_SLUG)
    await page.goto(postHref(ALFA_SLUG))

    const copyButton = page.getByRole('button', { name: 'Kopiuj link' })
    await expect(copyButton).toBeVisible()
    await copyButton.click()

    await expect(page.getByTestId('article-share-success')).toHaveCount(0)
    await expect
      .poll(async () =>
        page.evaluate(() => (window as unknown as { __clipboardText?: string }).__clipboardText),
      )
      .toBe(expectedUrl)

    await page.evaluate(() =>
      (window as unknown as { __resolveClipboardWrite?: () => void }).__resolveClipboardWrite?.(),
    )
    await expect(page.getByTestId('article-share-success')).toHaveText('Skopiowano')
    await expect
      .poll(async () =>
        page.evaluate(() => (window as unknown as { __clipboardText?: string }).__clipboardText),
      )
      .toBe(expectedUrl)

    await context.close()
  })

  test('AC15-N: odmowa schowka pokazuje zaznaczalny adres bez fałszywego potwierdzenia', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: true })
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
      navigator.clipboard.writeText = () => Promise.reject(new Error('denied'))
    })
    const page = await context.newPage()
    const expectedUrl = canonicalArticleUrl(ALFA_SLUG)
    await page.goto(postHref(ALFA_SLUG))

    await page.getByRole('button', { name: 'Kopiuj link' }).click()
    await expect(page.getByTestId('article-share-success')).toHaveCount(0)
    const manual = page.getByTestId('article-share-manual-url')
    await expect(manual).toBeVisible()
    await expect(manual).toHaveValue(expectedUrl)
    await manual.focus()
    const selection = await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>(
        '[data-testid="article-share-manual-url"]',
      )
      return input?.selectionStart === 0 && input.selectionEnd === input.value.length
    })
    expect(selection).toBe(true)

    await context.close()
  })

  test('AC15-B: anulowanie panelu systemowego nie pokazuje sukcesu ani błędu', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: true })
    await context.addInitScript(() => {
      navigator.share = () => Promise.reject(new DOMException('User cancelled', 'AbortError'))
    })
    const page = await context.newPage()
    await page.goto(postHref(ALFA_SLUG))

    await expect(page.getByRole('button', { name: 'Udostępnij' })).toBeVisible()
    await page.getByRole('button', { name: 'Udostępnij' }).click()

    await expect(page).toHaveURL(postHref(ALFA_SLUG))
    await expect(page.getByTestId('article-share-success')).toHaveCount(0)
    await expect(page.getByTestId('article-share-manual')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ALFA_TITLE)

    await context.close()
  })

  for (const viewport of VIEWPORTS) {
    for (const theme of ['light', 'dark'] as const) {
      test(`${viewport.width}px · ${theme}: udostępnianie mieści się bez poziomego przewijania`, async ({
        browser,
      }) => {
        const context = await browser.newContext({
          javaScriptEnabled: true,
          colorScheme: theme,
        })
        const page = await context.newPage()
        await page.setViewportSize(viewport)
        await page.goto(postHref(ALFA_SLUG))
        if (theme === 'dark') {
          await page.evaluate(() => {
            document.documentElement.dataset.theme = 'dark'
          })
        }

        const byline = page.getByTestId('article-byline')
        const shareButton = page.getByTestId('article-share-action')
        await expect(shareButton).toBeVisible()
        const bylineBox = await byline.boundingBox()
        const shareBox = await shareButton.boundingBox()
        expect(bylineBox).not.toBeNull()
        expect(shareBox).not.toBeNull()
        expect(shareBox!.x).toBeGreaterThanOrEqual(bylineBox!.x - 1)
        expect(shareBox!.x + shareBox!.width).toBeLessThanOrEqual(
          bylineBox!.x + bylineBox!.width + 1,
        )
        const bylineOverflow = await byline.evaluate((node) => node.scrollWidth - node.clientWidth)
        expect(bylineOverflow).toBeLessThanOrEqual(1)

        await context.close()
      })
    }
  }
})
