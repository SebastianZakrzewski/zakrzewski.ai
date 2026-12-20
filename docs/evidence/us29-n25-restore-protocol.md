# US29 · Protokół N25 — odtworzenie z niezależnej kopii

**Historia:** US29 · SEL-258 · **NFR:** N25 · **AC:** AC29-B, AC29-N · **Próba:** T08 (restore)  
**Data wykonania (automatyczne ćwiczenie izolowane):** 2026-12-20  
**Gałąź:** `feat/US29-cofniecie-i-odtworzenie` (commit: `git rev-parse HEAD` w raporcie JSON)

## Wykaz ilustracji (ścieżki względne repozytorium)

Plik: `ops/illustrations-manifest.sha256.json` — **bez** pola `root`; wyłącznie mapowanie ścieżka względna → SHA-256.

```bash
node scripts/generate-illustrations-manifest.mjs
```

## Ćwiczenie AC29-B — odtworzenie z archiwum `tar`

```bash
node scripts/drill-us29-n25-restore.mjs
```

Przebieg: niezależny bundle → manifest → `backup-bundle.tar` → rozpakowanie w izolacji → weryfikacja SHA-256 → `npm ci` + `npm run build` → `next start` → HTTP (`/`, artykuł z ilustracją, indeks JSON, plik okładki).

Metryki **RPO** / **RTO** są liczone w skrypcie; domyślna symulacja wieku kopii to 2 h (limit 24 h). Granica 24 h: `backupAgeMs = 24h` przechodzi, `24h + 1 ms` zapisuje naruszenie.

## Ćwiczenie AC29-N — uszkodzenie w **archiwum**

```bash
node scripts/drill-us29-n25-restore.mjs --mode=corrupt   # mutacja bajtu w tar
node scripts/drill-us29-n25-restore.mjs --mode=missing    # usunięcie pliku w tar
```

Uszkodzenie następuje **wewnątrz** ponownie spakowanego `tar` (`repackArchiveWithIllustrationFault`), następnie extract + porównanie z manifestem **przed** `npm ci`. Oczekiwany wynik: `checksum_failure_blocks_restore` i wskazanie `content/posts/publikacja-alfa/okladka.webp`.

## Raporty lokalne (poza Git)

- `ops/us29-n25-drill-report.json` — AC29-B  
- `ops/us29-n25-drill-report-corrupt.json` / `-missing.json` — AC29-N  

## Czego to nie zastępuje (do US32)

- Odtworzenie z **rzeczywistej** kopii zapasowej (poza VM agenta) i czasu jej wykonania w produkcji.
- Walidacja polityki retencji / off-site backup u dostawcy.
- Testy obciążeniowe po awarii na Vercel.

## Werdykt ćwiczenia izolowanego

**Zaliczono**, gdy pełny restore kończy się `report.ok === true`, a tryby `corrupt` / `missing` poprawnie **wykrywają** niezgodność (`report.ok === true` dla scenariusza negatywnego = wykrycie błędu). Szczegóły w raportach JSON z ostatniego uruchomienia.