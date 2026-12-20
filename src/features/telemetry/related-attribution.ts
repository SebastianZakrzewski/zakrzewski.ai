export const PENDING_RELATED_TTL_MS = 15_000

function articlePath(slug: string): string {
  return `/artykuly/${slug}`
}

const PENDING_KEY = 'zakrz.telemetry.pendingRelated'
const VIEW_PREFIX = 'zakrz.telemetry.articleView:'
const RELATED_SENT_PREFIX = 'zakrz.telemetry.relatedSent:'
const SPA_HANDOFF_KEY = 'zakrz.telemetry.readAlsoSpaHandoff'

export type PendingRelated = {
  viewId: string
  sourceSlug: string
  targetSlug: string
  sourcePath: string
  expiresAt: number
}

type SpaHandoff = {
  sourceSlug: string
  targetSlug: string
  expiresAt: number
}

export type RelatedNavigationContext = {
  referrer: string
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

export function setReadAlsoSpaHandoff(sourceSlug: string, targetSlug: string): void {
  if (typeof sessionStorage === 'undefined') return
  const handoff: SpaHandoff = {
    sourceSlug,
    targetSlug,
    expiresAt: Date.now() + PENDING_RELATED_TTL_MS,
  }
  sessionStorage.setItem(SPA_HANDOFF_KEY, JSON.stringify(handoff))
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
      typeof parsed.targetSlug === 'string' &&
      typeof parsed.sourcePath === 'string' &&
      typeof parsed.expiresAt === 'number'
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

function clearReadAlsoSpaHandoff(): void {
  if (typeof sessionStorage === 'undefined') return
  sessionStorage.removeItem(SPA_HANDOFF_KEY)
}

export function markRelatedOpenSent(viewId: string): void {
  if (typeof sessionStorage === 'undefined') return
  sessionStorage.setItem(`${RELATED_SENT_PREFIX}${viewId}`, '1')
}

export function wasRelatedOpenSent(viewId: string): boolean {
  if (typeof sessionStorage === 'undefined') return false
  return sessionStorage.getItem(`${RELATED_SENT_PREFIX}${viewId}`) === '1'
}

export function createPendingRelated(
  viewId: string,
  sourceSlug: string,
  targetSlug: string,
): PendingRelated {
  return {
    viewId,
    sourceSlug,
    targetSlug,
    sourcePath: articlePath(sourceSlug),
    expiresAt: Date.now() + PENDING_RELATED_TTL_MS,
  }
}

export function referrerMatchesSourceArticle(referrer: string, sourceSlug: string): boolean {
  if (!referrer) return false
  try {
    const path = new URL(referrer).pathname
    return path === articlePath(sourceSlug)
  } catch {
    return false
  }
}

function consumeSpaHandoff(sourceSlug: string, targetSlug: string): boolean {
  if (typeof sessionStorage === 'undefined') return false
  const raw = sessionStorage.getItem(SPA_HANDOFF_KEY)
  if (!raw) return false
  try {
    const handoff = JSON.parse(raw) as SpaHandoff
    const valid =
      handoff.sourceSlug === sourceSlug &&
      handoff.targetSlug === targetSlug &&
      typeof handoff.expiresAt === 'number' &&
      Date.now() <= handoff.expiresAt
    clearReadAlsoSpaHandoff()
    return valid
  } catch {
    clearReadAlsoSpaHandoff()
    return false
  }
}

function navigationConfirmed(pending: PendingRelated, context: RelatedNavigationContext): boolean {
  if (referrerMatchesSourceArticle(context.referrer, pending.sourceSlug)) return true
  return consumeSpaHandoff(pending.sourceSlug, pending.targetSlug)
}

/**
 * Po potwierdzonym wejściu w inny wpis z „Czytaj także” zwraca dane do related_open (max raz na viewId).
 */
export function consumeConfirmedRelatedOpen(
  landedSlug: string,
  context: RelatedNavigationContext,
): PendingRelated | null {
  const pending = readPendingRelated()
  if (!pending || pending.targetSlug !== landedSlug) return null
  if (Date.now() > pending.expiresAt) {
    clearPendingRelated()
    return null
  }
  if (wasRelatedOpenSent(pending.viewId)) {
    clearPendingRelated()
    return null
  }
  if (!navigationConfirmed(pending, context)) {
    clearPendingRelated()
    return null
  }
  markRelatedOpenSent(pending.viewId)
  clearPendingRelated()
  return pending
}

export function isPrimaryUnmodifiedClick(event: MouseEvent): boolean {
  if (event.defaultPrevented) return false
  if (event.button !== 0) return false
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false
  return true
}
