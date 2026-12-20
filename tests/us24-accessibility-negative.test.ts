import { describe, expect, it } from 'vitest'
import {
  gateFromAxeViolations,
  gateFromContrastSamples,
  gateFromFocusTrapMarkup,
  mergeAuditGates,
  us24PositiveSignOff,
} from '../src/features/accessibility/audit-gate.ts'
import { contrastRatio, parseRgb } from '../src/features/accessibility/contrast.ts'

describe('US24 · AC24-N — bramka audytu (próba kontrolna)', () => {
  it('odrzuca syntetyczne naruszenie axe (kontrast)', () => {
    const bad = gateFromAxeViolations([
      {
        id: 'color-contrast',
        description: 'Element has insufficient color contrast',
        nodes: [{}],
      },
    ])
    expect(bad.ok).toBe(false)
    expect(bad.violations.some((v) => v.id === 'color-contrast')).toBe(true)

    const good = gateFromAxeViolations([])
    expect(good.ok).toBe(true)
  })

  it('odrzuca parę poniżej 4,5:1 dla tekstu zwykłego', () => {
    const fg = parseRgb('rgb(204, 204, 204)')!
    const bg = parseRgb('rgb(255, 255, 255)')!
    const ratio = contrastRatio(fg, bg)
    expect(ratio).toBeLessThan(4.5)

    const gate = gateFromContrastSamples([
      {
        label: 'negative-control',
        ratio,
        requirement: 'normal',
        foreground: 'rgb(204, 204, 204)',
        background: 'rgb(255, 255, 255)',
      },
    ])
    expect(gate.ok).toBe(false)
    expect(gate.contrastFailures.length).toBe(1)
  })

  it('wykrywa pułapkę fokusu w markupie kontrolnym', () => {
    const trapHtml = `
      <div role="dialog" aria-modal="true" tabindex="0">
        <button>Schwytany</button>
      </div>
    `
    expect(gateFromFocusTrapMarkup(trapHtml).ok).toBe(false)

    const safeHtml = `
      <div role="dialog" aria-modal="true" data-focus-trap-exit tabindex="0">
        <button>Zamknij</button>
      </div>
    `
    expect(gateFromFocusTrapMarkup(safeHtml).ok).toBe(true)
  })

  it('pozytywny odbiór wymaga braku naruszeń we wszystkich bramkach', () => {
    const signOff = us24PositiveSignOff([
      gateFromAxeViolations([]),
      gateFromContrastSamples([
        {
          label: 'body',
          ratio: 7,
          requirement: 'normal',
          foreground: 'rgb(0,0,0)',
          background: 'rgb(255,255,255)',
        },
      ]),
    ])
    expect(signOff.ok).toBe(true)

    const blocked = us24PositiveSignOff([
      gateFromAxeViolations([]),
      gateFromAxeViolations([{ id: 'keyboard-trap', description: 'trap', nodes: [] }]),
    ])
    expect(blocked.ok).toBe(false)
    expect(mergeAuditGates(signOff, blocked).ok).toBe(false)
  })
})
