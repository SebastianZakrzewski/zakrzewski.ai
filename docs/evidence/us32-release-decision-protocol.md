# US32 · Decyzja o wydaniu — protokół Sebastiana Zakrzewskiego

**Identyfikator:** SEL-261 · **Sprint:** S5 · **Data protokołu:** 2026-12-20  
**Commit kandydata:** `7cb84ee51d56867f382e726afac59210202882f0` · **Manifest:** `docs/evidence/us32-release-decision-manifest.json`

## Cel

Jednorazowa ocena kandydata do premiery MVP przed otwarciem ruchu: zebranie dowodów T01–T08, sześciu zależności (US24–US31), kontrol prywatności i wydania oraz zapis decyzji właściciela. Ruch na własną domenę i przegląd metryk produkcyjnych następują według harmonogramu poniżej.

## Zależności historii (gotowość)

| Historia | Dowód | Uwagi |
|---|---|---|
| **US24** Dostępność i układ | [us24-accessibility-layout-protocol.md](./us24-accessibility-layout-protocol.md) | N01–N08; T01–T04, T07 w CI; N02/N06 fizycznie — pending |
| **US25** Wydajność i skala | [us25-performance-report.md](./us25-performance-report.md) | 24 zimne wejścia, N12 skala |
| **US26** Pomiar drugiej lektury | [us26-telemetry-verification.md](./us26-telemetry-verification.md) | N20, N13 kontrolne |
| **US29** Cofnięcie i odtworzenie | [us29-n24-rollback-protocol.md](./us29-n24-rollback-protocol.md), [us29-n25-restore-protocol.md](./us29-n25-restore-protocol.md) | T08, N24, N25 |
| **US30** Alarm o awarii | `tests/us30-monitoring.test.ts` | N26 — ćwiczenie izolowane |
| **US31** Materiały premierowe | [us31-premiere-readiness-protocol.md](./us31-premiere-readiness-protocol.md) | T05 na `content/posts` |

## Próby przekrojowe T01–T08 (commit `7cb84ee`)

| Próba | Zakres | Dowód automatyczny |
|---|---|---|
| **T01** | Motyw, obrót, odświeżenie | `tests/theme.spec.ts`, `tests/us24-dostepnosc-uklad.spec.ts` |
| **T02** | Filtry, powrót, URL archiwum | `tests/us11-archive-return.spec.ts`, `tests/us10-filtry-w-adresie.spec.ts` |
| **T03** | Spotlight, źródła, lektura | `tests/us22-spotlight.spec.ts`, `tests/us14-nawigacja-w-tekscie.spec.ts` |
| **T04** | Awaria indeksu, pusta lista | `tests/us23-spotlight.spec.ts`, `tests/us12-pusta-lista-odswiezanie.spec.ts` |
| **T05** | Szkic + 3 publikacje, artefakty | `tests/t05-draft-isolation.test.ts`, `tests/draft-isolation.spec.ts`, `tests/shared-catalog.spec.ts` |
| **T06** | Plan → wyniki, jeden slug | [us20-results-update-evidence.md](./us20-results-update-evidence.md), `tests/us20-results-update.*` |
| **T07** | Autor, kontakt, polityka, 404 | `tests/us17-stopka-prywatnosc-404.spec.ts`, `tests/us16-biogram-kontakt.spec.ts` |
| **T08** | Rollback poza produkcją | [us29-n24-rollback-protocol.md](./us29-n24-rollback-protocol.md), `tests/us29-recovery.test.ts` |

**AC32-N:** brak dowodu T05 lub zmiana commita po poprawce bez ponowienia prób utrzymuje odbiór **otwarty** (`approved: false`) — weryfikacja: `tests/us32-release-decision.test.ts`.

## Kontrole wydania (N15–N22, prywatność)

| ID | Status | Opis |
|---|---|---|
| **N20** | verified | Zakres telemetryki i polityka — [us26-telemetry-verification.md](./us26-telemetry-verification.md) |
| **N15** | verified | HTML bez JS — `tests/us13-article-html.spec.ts` |
| **N16** | verified | RSS, mapa, 404, brak indeksowania podglądu — `tests/us04-visibility.spec.ts` |
| **N17** | verified | Izolacja szkicu — T05 |
| **N18** | verified | Kontrola zmiany — `tests/change-control.test.ts` |
| **N19** | verified | HTTPS, CSP, skan sekretów — `tests/security-headers.spec.ts` |
| **N22** | verified | Bramka CI / ścieżka wydania — `tests/change-control.test.ts` |

## DNS, HTTPS, przekierowania, indeksowanie

| Element | Status | Szczegóły |
|---|---|---|
| Wdrożenie Vercel (`.vercel.app`) | **verified** | Kandydat build gotowy do `Production Deploy` po tej decyzji |
| Domena **zakrzewski.ai** | **pending-external** | DNS **NXDOMAIN** (2026-12-20); cutover po rekordach u rejestratora |
| HTTPS / nagłówki | **verified** | `scripts/security-headers.mjs`, `tests/security-headers.spec.ts` |
| robots / sitemap (produkcja) | **verified** | `tests/render-sitemap-xml.test.ts`; włączenie ruchu po zgodzie właściciela |
| Urządzenia fizyczne N02/N06 | **pending-external** | Pełne CI; potwierdzenie Sebastiana na sprzęcie docelowym |

## Pomiary — AC32-B (przed ruchem)

| NFR | Status przed premierą | Dowód / plan |
|---|---|---|
| **N13** | **verified-controlled** | LCP/CLS/INP w izolacji — `tests/us26-telemetry.spec.ts`, [us26-telemetry-verification.md](./us26-telemetry-verification.md) |
| **N14** | **scheduled-post-launch** | Raport p75 z wizyt — brak danych przed startem; **przegląd: 2027-01-20** (30 dni po 2026-12-20) |
| **N27** | **scheduled-post-launch** | Kontrola HTTPS po wdrożeniach (US33) — **przegląd: 2027-01-20** |

## Kontrole jakości na commicie `7cb84ee`

| Polecenie | Oczekiwany wynik |
|---|---|
| `npm run check` | Wszystkie bramki, w tym Vitest US32 |
| `npm run build` | Kompilacja po `build-content` |
| `npm run test:release` | Playwright release (fixture T05 / premiera wg CI) |
| `npm audit --omit=dev` | 0 podatności |

Wyniki wykonania na gałęzi PR US32 dołącza opis zmiany.

## Decyzja właściciela

| Pole | Wartość |
|---|---|
| **Decydent** | Sebastian Zakrzewski |
| **Data** | 2026-12-20T12:00:00.000Z |
| **Zakres** | Autoryzacja wdrożenia MVP na produkcję Vercel (kandydat `7cb84ee`) |
| **Ruch na zakrzewski.ai** | Po skonfigurowaniu DNS → Vercel (obecnie pending-external) |
| **Indeksowanie po zgodzie** | Konfiguracja produkcyjna gotowa; włączenie zgodne z manifestem |
| **Następny przegląd danych** | **2027-01-20** (N14, N27) |

**Podpis (AC32-P):** Sebastian Zakrzewski — autoryzacja zapisana w manifeście JSON (`ownerDecision.status: authorized`).

## Bramka automatyczna

Moduł: `src/lib/release-decision.ts` — `loadReleaseDecisionManifest`, `evaluateReleaseDecision`.  
Testy: `tests/us32-release-decision.test.ts`.