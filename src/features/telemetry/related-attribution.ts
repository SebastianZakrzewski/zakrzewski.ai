const PENDING_KEY = 'zakrz.telemetry.pendingRelated'
const VIEW_PREFIX = 'zakrz.telemetry.articleView:'
const RELATED_SENT_PREFIX = 'zakrz.telemetry.relatedSent:'

export type PendingRelated = {
  viewId: string
  sourceSlug: string
  targetSlug: string
}

export function createArticleViewId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function setArticleViewContext(slug: string, viewId: string): void {
  if (typeof sessionStorage === 'undefined') return
  sessionStorage.setItem(`${VIEW_PREFIX}${slug}`, viewId)
}

export function readArticleViewId(slug: string): string | null {
  if (typeof sessionStorage === 'undefined') return null
  return sessionStorage.getItem(`${VIEW_PREFIX}${slug}`)
}

export function setPendingRelated(pending: PendingRelated): void {
  if (typeof sessionStorage === 'undefined') return
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
}

export function readPendingRelated(): PendingRelated | null {
  if (typeof sessionStorage === 'undefined') return null
  const raw = sessionStorage.getItem(PENDING_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as PendingRelated
    if (
      typeof parsed.viewId === 'string' &&
      typeof parsed.sourceSlug === 'string' &&
      typeof parsed.targetSlug === 'string'
    ) {
      return parsed
    }
  } catch {
    /* ignore */
  }
  return null
}

export function clearPendingRelated(): void {
  if (typeof sessionStorage === 'undefined') return
  sessionStorage.removeItem(PENDING_KEY)
}

export function markRelatedOpenSent(viewId: string): void {
  if (typeof sessionStorage === 'undefined') return
  sessionStorage.setItem(`${RELATED_SENT_PREFIX}${viewId}`, '1')
}

export function wasRelatedOpenSent(viewId: string): boolean {
  if (typeof sessionStorage === 'undefined') return false
  return sessionStorage.getItem(`${RELATED_SENT_PREFIX}${viewId}`) === '1'
}

/**
 * Po potwierdzonym wejściu w inny wpis z „Czytaj także” zwraca dane do related_open (max raz na viewId).
 */
export function consumeConfirmedRelatedOpen(landedSlug: string): PendingRelated | null {
  const pending = readPendingRelated()
  if (!pending || pending.targetSlug !== landedSlug) return null
  if (wasRelatedOpenSent(pending.viewId)) {
    clearPendingRelated()
    return null
  }
  markRelatedOpenSent(pending.viewId)
  clearPendingRelated()
  return pending
}
