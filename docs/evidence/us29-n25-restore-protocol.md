# US29 · Protokół N25 — odtworzenie z niezależnej kopii

**Historia:** US29 · SEL-258 · **NFR:** N25 · **AC:** AC29-B, AC29-N · **Próba:** T08 (restore)  
**Data wykonania:** 2026-12-20 (środowisko izolowane, agent cloud)  
**Gałąź / commit:** `feat/US29-cofniecie-i-odtworzenie` · `0117bd4e39effa61d5ef74d681ecb6c30796b53c`

## Cel

Z niezależnej kopii (archiwum `tar` + wykaz SHA-256 ilustracji) odtworzyć repozytorium i źródłowe ilustracje w izolacji, zweryfikować sumy, zbudować serwis od zera i otworzyć wpis z obrazem. Zmierzyć **RPO** (wiek kopii vs 24 h) i **RTO** (czas odtworzenia vs 4 h). Osobno sprawdzić wykrycie uszkodzonej ilustracji (**AC29-N**).

## Wykaz ilustracji (repozytorium)

Plik: `ops/illustrations-manifest.sha256.json` (2 pliki w `public/images/` na `main`; w kopii ćwiczeniowej T05 — 6 plików łącznie z okładkami w `content/posts/`).

Generowanie:

```bash
node scripts/generate-illustrations-manifest.mjs
```

## Ćwiczenie AC29-B — odtworzenie poprawnej kopii

```bash
node scripts/drill-us29-n25-restore.mjs
```

| Metryka | Limit NFR | Wynik ćwiczenia | Status |
|---|---:|---:|---|
| RPO (wiek kopii) | ≤ 24 h | 2 h (symulacja: `backupAgeMs = 7 200 000`) | w limicie |
| RTO (od potwierdzenia do gotowego serwisu) | ≤ 4 h | **28 045 ms** (~28 s) | w limicie |
| Weryfikacja SHA-256 | zgodność | `checksum.ok`: true, 6 plików | OK |
| Build od zera | `npm ci` + `npm run build` | build **21 876 ms** | OK |
| HTTP | `/`, `/artykuly/publikacja-alfa`, indeks, `/posts/.../okladka.webp` | wszystkie **200**, `indexPath`: `/search/index.70b90b861808.json` | OK |

Data nominalna kopii w raporcie: `2026-12-20T04:02:09.428Z` (wiek 2 h względem momentu ćwiczenia).

## Ćwiczenie AC29-N — uszkodzona ilustracja

```bash
node scripts/drill-us29-n25-restore.mjs --mode=corrupt
```

| Oczekiwane | Wynik |
|---|---|
| Porównanie z wykazem wykrywa plik | `content/posts/publikacja-alfa/okladka.webp` (hash mismatch) |
| Odtworzenie zablokowane do odzyskania poprawnej kopii | `restore.skipped`, `reason`: `checksum_failure_blocks_restore` |
| Werdykt ćwiczenia negatywnego | **zaliczono** (wykryto uszkodzenie) |

## Sposób techniczny (skrót)

1. Utworzenie niezależnego bundle w `os.tmpdir()` (źródła + `public/images` + treści T05 jako `content/posts/`).
2. Wygenerowanie `ops/illustrations-manifest.sha256.json` wewnątrz bundle i archiwum `backup-bundle.tar`.
3. Rozpakowanie do czystego katalogu, `npm ci`, `npm run build` z `CONTENT_POSTS_DIR=content/posts`.
4. `next start` i próby HTTP (opcjonalnie wyłączone flagą `--no-http`).

## Dowody maszynowe (lokalne, poza Git)

- `ops/us29-n25-drill-report.json` — przebieg AC29-B  
- `ops/us29-n25-drill-report-corrupt.json` — AC29-N  

## Werdykt N25

**Zaliczono** — poprawne odtworzenie z kopii ≤ 24 h w czasie ≪ 4 h; sumy SHA-256 zweryfikowane; uszkodzenie ilustracji wykryte i blokuje restore do czasu odzyskania poprawnej kopii.