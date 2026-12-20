export type FocusTrapProbeResult = {
  trapped: boolean
  visitedFocusIds: string[]
}

/** Wynik behawioralny: Tab nie wraca do elementu poza kontenerem pułapki. */
export function gateFromFocusTrapProbe(result: FocusTrapProbeResult): {
  ok: boolean
  violations: Array<{ source: string; id: string; detail: string }>
} {
  if (!result.trapped) {
    return { ok: true, violations: [] }
  }
  return {
    ok: false,
    violations: [
      {
        source: 'focus-trap',
        id: 'keyboard-trap',
        detail: `Fokus nie opuścił pułapki po ${result.visitedFocusIds.length} naciśnięciach Tab (ścieżka: ${result.visitedFocusIds.join(' → ')})`,
      },
    ],
  }
}
