# US25 · Raport wydajności i skali

Wygenerowano: 2026-12-20T05:57:02.149Z

### Profil pomiarowy N09 (CPU + sieć)

- **mobile** · 390×844 px · CPU ×4 · mobilny · ~1,5 Mb/s down, 40 ms RTT
- **desktop** · 1200×900 px · CPU ×1 · desktop · 20 Mb/s down, 5 ms RTT

## AC25-P · 24 zimne wejścia (N09)

| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |
|---|---|---:|---:|---:|---|
| mobile | / | 276 | 0.0000 | 272.90 | ΔLCP 136 ms, ΔCLS 0, Δtransfer -24.95 KiB |
| mobile | /artykuly | 268 | 0.0000 | 296.52 | ΔLCP 144 ms, ΔCLS 0, Δtransfer 0.83 KiB |
| mobile | /artykuly/publikacja-alfa | 264 | 0.0000 | 274.90 | ΔLCP 132 ms, ΔCLS 0, Δtransfer -23.07 KiB |
| mobile | /laboratorium | 256 | 0.0000 | 266.77 | ΔLCP 132 ms, ΔCLS 0, Δtransfer 0.95 KiB |
| desktop | / | 72 | 0.0000 | 304.61 | ΔLCP 16 ms, ΔCLS 0, Δtransfer 0.95 KiB |
| desktop | /artykuly | 72 | 0.0000 | 308.33 | ΔLCP 4 ms, ΔCLS 0, Δtransfer 0.83 KiB |
| desktop | /artykuly/publikacja-alfa | 64 | 0.0000 | 308.12 | ΔLCP 8 ms, ΔCLS 0, Δtransfer 2.83 KiB |
| desktop | /laboratorium | 60 | 0.0000 | 304.56 | ΔLCP 4 ms, ΔCLS 0, Δtransfer 0.95 KiB |

### Surowe próby (24 zimne wejścia)

| # | Profil | Trasa | Próba | LCP (ms) | CLS | Transfer (KiB) | N10 | N11 naruszenia | Powtórka |
|---:|---|---|---:|---:|---:|---:|:---:|---|:---:|
| 1 | mobile | / | 1 | 284 | 0.0000 | 272.90 | OK | — | nie |
| 2 | mobile | / | 2 | 276 | 0.0000 | 272.90 | OK | — | nie |
| 3 | mobile | / | 3 | 248 | 0.0000 | 272.89 | OK | — | nie |
| 4 | mobile | /artykuly | 1 | 304 | 0.0000 | 296.52 | OK | — | nie |
| 5 | mobile | /artykuly | 2 | 260 | 0.0000 | 296.52 | OK | — | nie |
| 6 | mobile | /artykuly | 3 | 268 | 0.0000 | 296.52 | OK | — | nie |
| 7 | mobile | /artykuly/publikacja-alfa | 1 | 264 | 0.0000 | 274.90 | OK | — | nie |
| 8 | mobile | /artykuly/publikacja-alfa | 2 | 264 | 0.0000 | 274.90 | OK | — | nie |
| 9 | mobile | /artykuly/publikacja-alfa | 3 | 280 | 0.0000 | 274.90 | OK | — | nie |
| 10 | mobile | /laboratorium | 1 | 268 | 0.0000 | 266.77 | OK | — | nie |
| 11 | mobile | /laboratorium | 2 | 256 | 0.0000 | 266.77 | OK | — | nie |
| 12 | mobile | /laboratorium | 3 | 252 | 0.0000 | 266.77 | OK | — | nie |
| 13 | desktop | / | 1 | 72 | 0.0000 | 304.61 | OK | — | nie |
| 14 | desktop | / | 2 | 92 | 0.0000 | 304.61 | OK | — | nie |
| 15 | desktop | / | 3 | 64 | 0.0000 | 304.61 | OK | — | nie |
| 16 | desktop | /artykuly | 1 | 76 | 0.0000 | 308.33 | OK | — | nie |
| 17 | desktop | /artykuly | 2 | 72 | 0.0000 | 308.33 | OK | — | nie |
| 18 | desktop | /artykuly | 3 | 64 | 0.0000 | 308.33 | OK | — | nie |
| 19 | desktop | /artykuly/publikacja-alfa | 1 | 60 | 0.0000 | 308.12 | OK | — | nie |
| 20 | desktop | /artykuly/publikacja-alfa | 2 | 64 | 0.0000 | 308.12 | OK | — | nie |
| 21 | desktop | /artykuly/publikacja-alfa | 3 | 68 | 0.0000 | 308.12 | OK | — | nie |
| 22 | desktop | /laboratorium | 1 | 60 | 0.0000 | 304.56 | OK | — | nie |
| 23 | desktop | /laboratorium | 2 | 64 | 0.0000 | 304.57 | OK | — | nie |
| 24 | desktop | /laboratorium | 3 | 60 | 0.0000 | 304.56 | OK | — | nie |

Pełny JSON: `docs/evidence/us25-cold-loads.json`.

- **Spotlight UI (katalog perf):** 101 ms od otwarcia do pierwszego widocznego wyniku (desktop, token t05).

## AC25-N · N10 i N11

- **N10:** przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + Vitest `tests/us25-perf-negative.test.ts`).
- **N11 powtórki:** prób z powtórką budżetu: **0**; prób z naruszeniem po pomiarze (w tym po powtórce): **0**. Powtórka wykonuje drugie zimne wejście w tych samych warunkach CPU/sieci.

### Budżet transferu wejścia (N11 — robocze limity, KiB)

| Koszyk | Limit roboczy | mobile `/` mediana | desktop `/` mediana |
|---|---:|---:|---:|
| JavaScript | 200 | 144.50 | 170.40 |
| CSS | 50 | 8.60 | 8.60 |
| Fonty | 150 | 101.66 | 101.66 |
| Obrazy (hero/wpisy) | 250 / 450 | 1.70 | 3.16 |
| **Suma zasobów** | — | 272.90 | 304.61 |

### Kalibracja indeksu Spotlight (N11)

- Katalog **500** wpisów: rozmiar indeksu **342.71 KiB** (roboczy limit pierwszego otwarcia: **150 KiB**) — wymaga kalibracji / akceptacji właściciela przed egzekwowaniem; nie blokuje wydania MVP.

## AC25-B · Skala katalogu (N12)

| Wpisy | Slugi zgodne (katalog = indeks = mapa XML) | Budowa katalogu (ms) | Mapa XML `/artykuly/` | Indeks (KiB) | Czas do wyników (ms) | Trafienia |
|---:|---|---:|---:|---:|---:|---:|
| 3 | tak (3) | 32 | 3 | 1.36 | 21.979 (fetch 21.649 + parse 0.015 + zapytanie 0.315) | 2 |
| 50 | tak (50) | 111 | 50 | 34.03 | 7.505 (fetch 7.234 + parse 0.067 + zapytanie 0.203) | 50 |
| 500 | tak (500) | 547 | 500 | 342.71 | 6.965 (fetch 5.084 + parse 0.421 + zapytanie 1.46) | 500 |

Czas do wyników: HTTP pobranie indeksu, parse JSON i `searchIndexRecords` (izolowany serwer w `benchmark-catalog-scale.mjs`).

Źródło JSON: `docs/evidence/us25-scale-benchmark.json`.

