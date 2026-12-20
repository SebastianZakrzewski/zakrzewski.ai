import { evaluateContrastSample, type ContrastSample } from './contrast.ts'

export type AxeViolationLike = {
  id: string
  impact?: string | null
  description: string
  nodes: unknown[]
}

export type AuditGateResult = {
  ok: boolean
  violations: Array<{ source: string; id: string; detail: string }>
}

export function gateFromAxeViolations(violations: AxeViolationLike[]): AuditGateResult {
  const mapped = violations.map((v) => ({
    source: 'axe',
    id: v.id,
    detail: v.description,
  }))
  return { ok: mapped.length === 0, violations: mapped }
}

export function gateFromContrastSamples(
  samples: ContrastSample[],
): AuditGateResult & { contrastFailures: string[] } {
  const failures: string[] = []
  for (const sample of samples) {
    const result = evaluateContrastSample(sample)
    if (!result.ok) {
      failures.push(
        `${sample.label}: ${sample.ratio.toFixed(2)}:1 < ${result.minRequired}:1 (${sample.foreground} na ${sample.background})`,
      )
    }
  }
  const violations = failures.map((detail) => ({
    source: 'contrast',
    id: 'manual-contrast',
    detail,
  }))
  return {
    ok: failures.length === 0,
    violations,
    contrastFailures: failures,
  }
}

/** Wykrywa prostą pułapkę fokusu: element z tabindex bez możliwego wyjścia Tab. */
export function detectFocusTrapMarkup(html: string): boolean {
  const hasTrapContainer =
    /tabindex\s*=\s*["']?0["']?/i.test(html) &&
    /aria-modal\s*=\s*["']?true["']?/i.test(html) &&
    !/data-focus-trap-exit/i.test(html)
  const hasInertBackground = /inert/i.test(html) && /role\s*=\s*["']?dialog["']?/i.test(html)
  return hasTrapContainer && !hasInertBackground
}

export function gateFromFocusTrapMarkup(html: string): AuditGateResult {
  const trapped = detectFocusTrapMarkup(html)
  return trapped
    ? {
        ok: false,
        violations: [
          {
            source: 'focus-trap',
            id: 'keyboard-trap',
            detail: 'Wykryto dialog bez wyjścia z pułapki fokusu (próba kontrolna).',
          },
        ],
      }
    : { ok: true, violations: [] }
}

export function mergeAuditGates(...gates: AuditGateResult[]): AuditGateResult {
  const violations = gates.flatMap((gate) => gate.violations)
  return { ok: violations.length === 0, violations }
}

/** Bramka odbioru US24: brak naruszeń = zaliczenie pozytywne. */
export function us24PositiveSignOff(gates: AuditGateResult[]): AuditGateResult {
  return mergeAuditGates(...gates)
}
