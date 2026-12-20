const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'

export function listSpotlightFocusables(dialog: HTMLElement): HTMLElement[] {
  return [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.tabIndex !== -1 && !element.hasAttribute('disabled'),
  )
}

export function handleSpotlightTabKey(event: KeyboardEvent, dialog: HTMLElement): void {
  if (event.key !== 'Tab') return
  const focusables = listSpotlightFocusables(dialog)
  if (focusables.length === 0) return

  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  const active = document.activeElement

  if (event.shiftKey) {
    if (active === first || (active instanceof Node && !dialog.contains(active))) {
      event.preventDefault()
      last.focus()
    }
    return
  }

  if (active === last || (active instanceof Node && !dialog.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}
