# US20 · Aktualizacja wyników — dowód i lista redakcyjna

**Historia:** US20 (SEL-241) · **Wymagania:** F08, F14, Q06, N16, T06  
**Data przygotowania:** 2026-12-20 · **Wersja aplikacji:** gałąź PR (kompilacja CI)

## Cel

Ten sam slug publikacji eksperymentu przechodzi z etapu `plan` do `results` bez zmiany kanonicznego adresu, daty pierwszej publikacji i identyfikatora RSS. Kanały (archiwum, Laboratorium, Spotlight, RSS) pokazują dokładnie jedną pozycję.

## Dane testowe (syntetyczne, poza `content/posts`)

| Wariant | Katalog | Slug | `publishedAt` | `updatedAt` | Etap |
|---|---|---|---|---|---|
| Plan | `tests/fixtures/us20-plan-posts` | `eksperyment-kanalowy` | 2026-12-10 | — | `plan` |
| Wyniki | `tests/fixtures/us20-results-posts` | `eksperyment-kanalowy` | 2026-12-10 | 2026-12-18 | `results` |

## AC20-B — zgodność kanałów (automatycznie)

Porównanie przed/po w `tests/us20-results-update.test.ts`:

- Adres: `postHref('eksperyment-kanalowy')` bez zmian.
- `publishedAt`: 2026-12-10 bez zmian.
- RSS `<guid>`: `tag:zakrzewski.ai,2026-12:eksperyment-kanalowy` bez zmian.
- Liczność: po 1 wystąpieniu w archiwum, Laboratorium, indeksie Spotlight i RSS.
- Etykiety: plan → „Plan eksperymentu” / „Zobacz plan”; wyniki → „Wyniki eksperymentu” / „Zobacz wyniki”.

E2E: `tests/us20-results-update.spec.ts` (wariant wyników).

## AC20-P — lektura wyników (mieszane)

Automatyzacja (E2E) sprawdza:

- CTA na `/laboratorium` i status „Wyniki eksperymentu”.
- Artykuł: komponent `ExperimentComparison`, sekcja metadanych (data wyników, model, narzędzia, polecenie, liczba prób) oraz podsumowanie obserwacji, ograniczeń i wniosków.
- Datę pierwszej publikacji oraz datę aktualizacji na stronie wpisu.

**Do ręcznego przeglądu Sebastiana (AC20-P):** podgląd chroniony z wariantu wyników — czy treść MDX wiernie oddaje przebieg próby z danych testowych i czy porównanie oczekiwań z obserwacjami jest czytelne w obu motywach (320–1440 px).

## AC20-N — bramka redakcyjna i walidator

### Automatyczna walidacja (CI)

Przy `experiment.stage: "results"` wydanie wymaga m.in.:

- `updatedAt` oraz `experiment.resultsDate` (nie wcześniejszej niż `publishedAt`).
- Pól wyników w metadanych: `modelVersion`, `tools`, `prompt`, `trialCount`, `observations`, `limitations`, `conclusions`.
- Komponentu `ExperimentComparison` w treści MDX (porównanie oczekiwań i obserwacji).

Przykłady negatywne: `tests/us20-results-update.test.ts` (AC20-N).

### Lista kontrolna autora przed zmianą etapu na `results`

1. Plan był już opublikowany pod docelowym slugiem; `publishedAt` pozostaje datą planu.
2. Uzupełniono rzeczywiste `experiment.resultsDate`, wersję modelu, narzędzia, dokładne polecenie i liczbę prób.
3. W metadanych wpisano `observations`, `limitations` i `conclusions` (zwięzłe streszczenie; szczegóły mogą być w MDX).
4. W treści jest `ExperimentComparison` zestawiający oczekiwania z obserwacjami.
5. Ustawiono `updatedAt` na datę redakcyjnej aktualizacji (nie wcześniejszą niż `publishedAt`).
6. Autor przegląda podgląd: brak fikcyjnych wyników przy etapie `plan`; przy `results` — spójność z wykonaną próbą.
7. Dopiero po akceptacji scalenie PR i wdrożenie; produkcja pozostaje na planie, dopóki walidacja lub autor nie zatwierdzi kompletu.

**Oczekiwany wynik AC20-N:** materiał z etykietą wyników, lecz bez kompletnych obserwacji lub porównania, **nie przechodzi** walidacji wydania; publiczna wersja pozostaje planem do czasu poprawki i ponownego przeglądu.

## Kontrole wykonane w ramach zadania

| Polecenie | Wynik (lokalnie, 2026-12-20, po scaleniu z US19) |
|---|---|
| `npm ci` | OK |
| `npm run check` | OK — 112 testów Vitest (`tests/*.test.ts`), w tym US20 AC20-B/N i US19 |
| `npm run build` | OK |
| `npm run test:release` | OK — 98 scenariuszy Playwright (projekty `release`, `us18`, `us19`, `us20`); US19 AC19-P i US20 AC20-P/B bez naruszenia strict mode |
| `npm audit --omit=dev` | 0 podatności |
| `git diff origin/main -- src/features/content/generated/` | pusty (brak commitu artefaktów z fixture) |

## Ryzyko pozostałe

- Ręczny odbiór AC20-P i AC20-N przez Sebastiana nie zastępuje automatyzacji — wymagany podgląd przed publikacją premierową (US31/US32).
- Fixture `eksperyment-starszy` w US18 został uzupełniony o minimalny komplet wyników, aby nie łamać nowej walidacji etapu `results`.