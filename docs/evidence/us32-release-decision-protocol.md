# US32 · Decyzja o wydaniu — protokół kandydata

**Identyfikator:** SEL-261 · **Sprint:** S5 · **Data protokołu:** 2026-12-20  
**Commit kandydata:** `7cb84ee51d56867f382e726afac59210202882f0` · **Manifest:** `docs/evidence/us32-release-decision-manifest.json`

## Cel

Ocena kandydata do premiery MVP: dowody T01–T08, zależności US24–US31, kontrole wydania i **uczciwy** status decyzji właściciela. Kandydat **kodu i CI** może być gotowy do wdrożenia na Vercel; **ruch premierowy** (DNS, urządzenia fizyczne, podpis autora) pozostaje **pending** do potwierdzenia przez Sebastiana Zakrzewskiego.

## Zależności historii

| Historia | `satisfied` | Dowód | Blokada |
|---|---|---|---|
| **US24** | **false** | [us24-accessibility-layout-protocol.md](./us24-accessibility-layout-protocol.md) | N02/N06 na urządzeniach fizycznych (sekcja czytnik i obrót) |
| **US25** | true | [us25-performance-report.md](./us25-performance-report.md) | — |
| **US26** | true | [us26-telemetry-verification.md](./us26-telemetry-verification.md) | — |
| **US29** | true | [us29-n24](./us29-n24-rollback-protocol.md), [us29-n25](./us29-n25-restore-protocol.md) | — |
| **US30** | true | `tests/us30-monitoring.test.ts` | — |
| **US31** | **false** | [us31-premiere-readiness-protocol.md](./us31-premiere-readiness-protocol.md) | AC31-P — brak podpisu autora |

## Próby T01–T08 (commit `7cb84ee51d56867f382e726afac59210202882f0`)

| Próba | Dowód automatyczny |
|---|---|
| **T01** | `tests/theme.spec.ts`, `tests/us24-dostepnosc-uklad.spec.ts` |
| **T02** | `tests/us11-archive-return.spec.ts`, `tests/us10-filtry-w-adresie.spec.ts` |
| **T03** | `tests/us32-t03-premiere-query.test.ts` („mowi” → „Czy maszyna wie, co mówi?”), `tests/us22-spotlight.spec.ts` |
| **T04** | `tests/us23-spotlight.spec.ts`, `tests/us12-pusta-lista-odswiezanie.spec.ts` |
| **T05** | `tests/t05-draft-isolation.test.ts`, `tests/draft-isolation.spec.ts`, `tests/shared-catalog.spec.ts` |
| **T06** | [us20-results-update-evidence.md](./us20-results-update-evidence.md), `tests/us20-results-update.*` |
| **T07** | `tests/us17-stopka-prywatnosc-404.spec.ts`, `tests/us16-biogram-kontakt.spec.ts` |
| **T08** | [us29-n24-rollback-protocol.md](./us29-n24-rollback-protocol.md), `tests/us29-recovery.test.ts` |

## Kontrole wydania (manifest)

| ID | Status | Uwaga |
|---|---|---|
| N20, N15–N17, N19, robots/sitemap | verified (CI) | Dowody w testach Vitest/Playwright |
| **N18** | **pending-external** | MFA GitHub, ochrona gałęzi, dowód zatwierdzenia autora |
| **N22** | **pending-external** | Ścieżka CI→Vercel na produkcji |
| **https-redirects** | **pending-external** | Sonda HTTP→HTTPS po Production Deploy |
| **custom-domain-dns** | **pending-external** | `zakrzewski.ai` — **NXDOMAIN** (2026-12-20) |
| physical-device-n02-n06 | pending-external | Urządzenia Sebastiana |

## Pomiary (AC32-B)

| NFR | Przed premierą | Przegląd |
|---|---|---|
| **N13** | verified-controlled | `tests/us26-telemetry.spec.ts` |
| **N14** | scheduled-post-launch | **2027-01-20** |
| **N27** | scheduled-post-launch | **2027-01-20** |

## Decyzja właściciela

| Pole | Wartość |
|---|---|
| **`ownerDecision.status`** | **`pending`** (brak fałszywego podpisu) |
| Kandydat kodu/CI | Gotowy do wdrożenia Vercel po zamknięciu bramki US32 |
| Ruch na `zakrzewski.ai` | Po DNS i potwierdzeniu N02/N06 oraz AC31-P |
| `productionDeployAuthorized` | **false** do czasu decyzji Sebastiana |
| `indexingEnabledAfterSignOff` | **false** do czasu decyzji Sebastiana |

## Bramka

`src/lib/release-decision.ts` · testy: `tests/us32-release-decision.test.ts`, `tests/us32-t03-premiere-query.test.ts`