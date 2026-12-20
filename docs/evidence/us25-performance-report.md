# US25 · Raport wydajności i skali

Wygenerowano: 2026-12-20T06:09:11.040Z

### Profil pomiarowy N09 (CPU + sieć)

- **mobile** · 390×844 px · CPU ×4 · mobilny · ~1,5 Mb/s down, 40 ms RTT
- **desktop** · 1200×900 px · CPU ×1 · desktop · 20 Mb/s down, 5 ms RTT

## AC25-P · 24 zimne wejścia (N09)

| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |
|---|---|---:|---:|---:|---|
| mobile | / | 268 | 0.0012 | 272.91 | ΔLCP -8 ms, ΔCLS 0.0012, Δtransfer 0.01 KiB |
| mobile | /artykuly | 280 | 0.1242 | 296.53 | ΔLCP 12 ms, ΔCLS 0.1242, Δtransfer 0.01 KiB |
| mobile | /artykuly/publikacja-alfa | 284 | 0.0392 | 274.91 | ΔLCP 20 ms, ΔCLS 0.0392, Δtransfer 0.01 KiB |
| mobile | /laboratorium | 260 | 0.0167 | 266.79 | ΔLCP 4 ms, ΔCLS 0.0167, Δtransfer 0.01 KiB |
| desktop | / | 64 | 0.0015 | 304.63 | ΔLCP -8 ms, ΔCLS 0.0015, Δtransfer 0.01 KiB |
| desktop | /artykuly | 68 | 0.0016 | 308.33 | ΔLCP -4 ms, ΔCLS 0.0016, Δtransfer 0.01 KiB |
| desktop | /artykuly/publikacja-alfa | 64 | 0.0015 | 308.13 | ΔLCP 0 ms, ΔCLS 0.0015, Δtransfer 0.01 KiB |
| desktop | /laboratorium | 68 | 0.0014 | 304.58 | ΔLCP 8 ms, ΔCLS 0.0014, Δtransfer 0.01 KiB |

### Surowe próby (24 zimne wejścia)

| # | Profil | Trasa | Próba | LCP (ms) | CLS | Transfer (KiB) | N10 | N11 naruszenia | Powtórka |
|---:|---|---|---:|---:|---:|---:|:---:|---|:---:|
| 1 | mobile | / | 1 | 288 | 0.0012 | 272.91 | OK | — | nie |
| 2 | mobile | / | 2 | 268 | 0.0012 | 272.91 | OK | — | nie |
| 3 | mobile | / | 3 | 268 | 0.0012 | 272.91 | OK | — | nie |
| 4 | mobile | /artykuly | 1 | 280 | 0.1242 | 296.53 | OK | — | nie |
| 5 | mobile | /artykuly | 2 | 308 | 0.1242 | 296.53 | OK | — | nie |
| 6 | mobile | /artykuly | 3 | 272 | 0.1242 | 296.53 | OK | — | nie |
| 7 | mobile | /artykuly/publikacja-alfa | 1 | 272 | 0.0392 | 300.81 | OK | — | nie |
| 8 | mobile | /artykuly/publikacja-alfa | 2 | 284 | 0.0392 | 274.91 | OK | — | nie |
| 9 | mobile | /artykuly/publikacja-alfa | 3 | 300 | 0.0392 | 274.91 | OK | — | nie |
| 10 | mobile | /laboratorium | 1 | 260 | 0.0167 | 266.79 | OK | — | nie |
| 11 | mobile | /laboratorium | 2 | 260 | 0.0167 | 266.79 | OK | — | nie |
| 12 | mobile | /laboratorium | 3 | 256 | 0.0167 | 266.79 | OK | — | nie |
| 13 | desktop | / | 1 | 64 | 0.0015 | 304.63 | OK | — | nie |
| 14 | desktop | / | 2 | 64 | 0.0015 | 304.62 | OK | — | nie |
| 15 | desktop | / | 3 | 76 | 0.0015 | 304.63 | OK | — | nie |
| 16 | desktop | /artykuly | 1 | 68 | 0.0016 | 308.33 | OK | — | nie |
| 17 | desktop | /artykuly | 2 | 68 | 0.0016 | 308.33 | OK | — | nie |
| 18 | desktop | /artykuly | 3 | 72 | 0.0016 | 308.33 | OK | — | nie |
| 19 | desktop | /artykuly/publikacja-alfa | 1 | 72 | 0.0015 | 308.13 | OK | — | nie |
| 20 | desktop | /artykuly/publikacja-alfa | 2 | 64 | 0.0015 | 308.13 | OK | — | nie |
| 21 | desktop | /artykuly/publikacja-alfa | 3 | 64 | 0.0015 | 308.13 | OK | — | nie |
| 22 | desktop | /laboratorium | 1 | 64 | 0.0014 | 304.58 | OK | — | nie |
| 23 | desktop | /laboratorium | 2 | 100 | 0.0014 | 304.58 | OK | — | nie |
| 24 | desktop | /laboratorium | 3 | 68 | 0.0014 | 304.58 | OK | — | nie |

Pełny JSON: `docs/evidence/us25-cold-loads.json`.

- **Spotlight UI (katalog perf):** 116 ms od otwarcia do pierwszego widocznego wyniku (desktop, token t05).

## AC25-N · N10 i N11

- **N10:** przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + Vitest `tests/us25-perf-negative.test.ts`).
- **N11 powtórki:** prób z powtórką budżetu: **0**; prób z naruszeniem po pomiarze (w tym po powtórce): **0**. Powtórka wykonuje drugie zimne wejście w tych samych warunkach CPU/sieci.

### Budżet transferu wejścia (N11 — robocze limity, KiB)

| Koszyk | Limit roboczy | mobile `/` mediana | desktop `/` mediana |
|---|---:|---:|---:|
| JavaScript | 200 | 144.50 | 170.40 |
| CSS | 50 | 8.61 | 8.61 |
| Fonty | 150 | 101.66 | 101.66 |
| Obrazy (hero/wpisy) | 250 / 450 | 1.70 | 3.16 |
| **Suma zasobów** | — | 272.91 | 304.63 |

### Kalibracja indeksu Spotlight (N11)

- Katalog **500** wpisów: rozmiar indeksu **342.71 KiB** (roboczy limit pierwszego otwarcia: **150 KiB**) — wymaga kalibracji / akceptacji właściciela przed egzekwowaniem; nie blokuje wydania MVP.

## AC25-B · Skala katalogu (N12)

| Wpisy | Slugi zgodne (katalog = indeks = mapa XML) | Budowa katalogu (ms) | Mapa XML `/artykuly/` | Indeks (KiB) | Czas do wyników (ms) | Trafienia |
|---:|---|---:|---:|---:|---:|---:|
| 3 | tak (3) | 33 | 3 | 1.36 | 22.317 (fetch 21.979 + parse 0.017 + zapytanie 0.322) | 2 |
| 50 | tak (50) | 112 | 50 | 34.03 | 9.515 (fetch 9.093 + parse 0.1 + zapytanie 0.322) | 50 |
| 500 | tak (500) | 797 | 500 | 342.71 | 7.945 (fetch 6.068 + parse 0.438 + zapytanie 1.439) | 500 |

Czas do wyników: HTTP pobranie indeksu, parse JSON i `searchIndexRecords` (izolowany serwer w `benchmark-catalog-scale.mjs`).

Źródło JSON: `docs/evidence/us25-scale-benchmark.json`.

