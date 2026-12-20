# US29 · Protokół N24 — cofnięcie wydania (poza produkcją)

**Historia:** US29 · SEL-258 · **NFR:** N24 · **AC:** AC29-P · **Próba:** T08 (rollback)  
**Data wykonania (automatyczne ćwiczenie izolowane):** 2026-12-20  
**Gałąź:** `feat/US29-cofniecie-i-odtworzenie` (commit w momencie ćwiczenia: `git rev-parse HEAD` w raporcie JSON)

## Co ćwiczenie automatyczne obejmuje

| Element | Opis |
|---|---|
| Snapshoty wydań A/B | Zestaw T05 w `os.tmpdir()`, osobne kompilacje katalogu treści, niezmienne snapshoty na dysku |
| Cofnięcie artefaktów | Przywrócenie drzewa snapshotu **A** do `generated/active` **bez** ponownego `buildContentArtifacts` dla A |
| Przełączenie HTTP (`--http`) | Osobne izolowane workspace: najpierw **serwuje się wydanie B** (tytuł `USZKODZONE-WYDANIE-B-8731`), potem zatrzymanie i **serwuje się wcześniej zbudowane A** (bez przebudowy A) |
| Indeks Spotlight | JSON indeksu musi zawierać tytuł rekordu `publikacja-alfa` zgodny z aktywnym wydaniem (nie samo `"records"`) |
| Bramka Git | Osobne tymczasowe repozytorium: redeploy zablokowany przy treści B, odblokowany po commicie naprawczym |

## Sposób uruchomienia

```bash
node scripts/drill-us29-n24-rollback.mjs
node scripts/drill-us29-n24-rollback.mjs --http
```

Raport (bez treści HTML): `ops/us29-n24-drill-report.json` (`.gitignore`).

## Czego to nie zastępuje (do US32 / produkcja)

- **Vercel Instant Rollback** na docelowym hostingu — osobna weryfikacja na środowisku premiery.
- Porównanie z faktycznym `RELEASE_ID` / deploymentem produkcyjnym.
- Decyzja właściciela o ponownym wdrożeniu po poprawce w Git.

## Werdykt ćwiczenia izolowanego

**Zaliczono**, gdy `report.ok === true` (fingerprinty, bramka Git oraz — przy `--http` — próby B na żywo, potem A na żywo). Szczegóły czasów i hashów: raport JSON z ostatniego uruchomienia na tej gałęzi.