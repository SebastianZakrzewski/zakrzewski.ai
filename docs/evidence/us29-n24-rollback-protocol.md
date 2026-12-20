# US29 · Protokół N24 — cofnięcie wydania (poza produkcją)

**Historia:** US29 · SEL-258 · **NFR:** N24 · **AC:** AC29-P · **Próba:** T08 (rollback)  
**Data wykonania:** 2026-12-20 (środowisko izolowane, agent cloud)  
**Gałąź / commit:** `feat/US29-cofniecie-i-odtworzenie` · `0117bd4e39effa61d5ef74d681ecb6c30796b53c`

## Cel

Poza produkcją symulować wydanie **B** zastępujące **A**, cofnąć stan do **A** i potwierdzić spójność strony głównej, artykułu kontrolnego oraz indeksu Spotlight względem wydania **A**. Zarejestrować wymóg poprawki w Git przed ponownym wdrożeniem.

## Sposób wykonania (automatyzacja)

```bash
node scripts/drill-us29-n24-rollback.mjs          # fingerprint katalogu + rollback
node scripts/drill-us29-n24-rollback.mjs --http   # dodatkowo GET /, artykuł, indeks JSON
```

Dane wejściowe: zestaw T05 (`tests/fixtures/t05-posts`) w katalogu tymczasowym (`os.tmpdir()`). Artefakty ćwiczenia nie trafiają do repozytorium.

## Przebieg ćwiczenia

| Krok | Opis | Wynik |
|---|---|---|
| 1 | Zbudowano wydanie **A** (release-a) | `searchIndexHash`: `70b90b861808` |
| 2 | Zbudowano wydanie **B** ze zmienionym tytułem `publikacja-alfa` | `searchIndexHash`: `6c0e85f59bda` (różny od A) |
| 3 | Cofnięto artefakty do snapshotu **A** | `fingerprintsMatchReleaseA`: true, czas rollbacku: **13 ms** |
| 4 | Próba HTTP na izolowanym `next start` (opcja `--http`) | start `/`, `/artykuly/publikacja-alfa`, `/search/index.70b90b861808.json` — wszystkie **200**, fragmenty zgodne z A |

## Root cause w Git (blokada ponownego deployu)

| Pole | Wartość |
|---|---|
| Wymagana poprawka w Git | **tak** |
| Plik | `content/posts/publikacja-alfa/index.mdx` (ścieżka logiczna w symulacji) |
| Opis | Symulacja wadliwego deployu: zmiana tytułu w wydaniu B |

## Sumy kontrolne (wydanie A)

| Artefakt | SHA-256 |
|---|---|
| Treść pliku indeksu JSON | `a2461d0cc6cf3f9891d17862183af117d854ebda7ad137159dbf9fd13f2c5357` |
| Artykuł kontrolny | slug `publikacja-alfa`, tytuł `Pierwsza publikacja wyjatekxspotlight8731` |
| Indeks publiczny | `/search/index.70b90b861808.json` |

## Dowód maszynowy (lokalny, poza Git)

Pełny raport JSON (bez treści HTML): `ops/us29-n24-drill-report.json` (plik w `.gitignore`).

## Werdykt N24

**Zaliczono** — po cofnięciu fingerprinty i próby HTTP odpowiadają wydaniu **A**; przed ponownym wdrożeniem wymagana jest korekta przyczyny wydania **B** w Git.