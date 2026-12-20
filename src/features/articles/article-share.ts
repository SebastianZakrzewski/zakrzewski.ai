export type ShareArticleOutcome = 'shared' | 'aborted' | 'unavailable' | 'failed'

export type CopyArticleUrlOutcome = 'copied' | 'unavailable' | 'failed'

type ShareNavigator = { share?: Navigator['share'] }

type ClipboardNavigator = { clipboard?: Pick<Clipboard, 'writeText'> }

export function navigatorShareAvailable(
  nav: ShareNavigator | undefined = typeof navigator !== 'undefined' ? navigator : undefined,
): boolean {
  return typeof nav?.share === 'function'
}

export function clipboardWriteAvailable(
  nav: ClipboardNavigator | undefined = typeof navigator !== 'undefined' ? navigator : undefined,
): boolean {
  return typeof nav?.clipboard?.writeText === 'function'
}

export async function shareArticleUrl(
  shareUrl: string,
  title: string,
  nav: ShareNavigator = navigator,
): Promise<ShareArticleOutcome> {
  if (typeof nav.share !== 'function') {
    return 'unavailable'
  }
  try {
    await nav.share({ url: shareUrl, title })
    return 'shared'
  } catch (error) {
    if (isShareAbortError(error)) {
      return 'aborted'
    }
    return 'failed'
  }
}

function isShareAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  )
}

export async function copyArticleUrl(
  shareUrl: string,
  nav: ClipboardNavigator = navigator,
): Promise<CopyArticleUrlOutcome> {
  if (typeof nav.clipboard?.writeText !== 'function') {
    return 'unavailable'
  }
  try {
    await nav.clipboard.writeText(shareUrl)
    return 'copied'
  } catch {
    return 'failed'
  }
}
