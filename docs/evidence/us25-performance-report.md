# US25 · Raport wydajności i skali

Wygenerowano: 2026-12-21T12:50:21.748Z

### Profil pomiarowy N09 (CPU + sieć)

- **mobile** · 390×844 px · CPU ×4 · mobilny · ~1,5 Mb/s down, 40 ms RTT
- **desktop** · 1200×900 px · CPU ×1 · desktop · 20 Mb/s down, 5 ms RTT

## AC25-P · 24 zimne wejścia (N09)

| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |
|---|---|---:|---:|---:|---|
| mobile | / | 292 | 0.0007 | 391.42 | ΔLCP 24 ms, ΔCLS -0.0005, Δtransfer 118.52 KiB |
| mobile | /artykuly | 288 | 0.0003 | 421.40 | ΔLCP 8 ms, ΔCLS -0.1239, Δtransfer 124.87 KiB |
| mobile | /artykuly/publikacja-alfa | 308 | 0.0304 | 458.84 | ΔLCP 24 ms, ΔCLS -0.0088, Δtransfer 183.93 KiB |
| mobile | /laboratorium | 292 | 0.0007 | 386.56 | ΔLCP 32 ms, ΔCLS -0.0159, Δtransfer 119.78 KiB |
| desktop | / | 68 | 0.0013 | 422.11 | ΔLCP 4 ms, ΔCLS -0.0002, Δtransfer 117.48 KiB |
| desktop | /artykuly | 72 | 0.0012 | 430.22 | ΔLCP 4 ms, ΔCLS -0.0004, Δtransfer 121.88 KiB |
| desktop | /artykuly/publikacja-alfa | 68 | 0.0013 | 464.66 | ΔLCP 4 ms, ΔCLS -0.0002, Δtransfer 156.52 KiB |
| desktop | /laboratorium | 76 | 0.0015 | 421.84 | ΔLCP 8 ms, ΔCLS 0.0002, Δtransfer 117.26 KiB |

### Surowe próby (24 zimne wejścia)

| # | Profil | Trasa | Próba | LCP (ms) | CLS | Transfer (KiB) | N10 | N11 naruszenia | Powtórka |
|---:|---|---|---:|---:|---:|---:|:---:|---|:---:|
| 1 | mobile | / | 1 | 288 | 0.0007 | 391.42 | OK | fonts | tak |
| 2 | mobile | / | 2 | 296 | 0.0007 | 391.42 | OK | fonts | tak |
| 3 | mobile | / | 3 | 292 | 0.0007 | 391.42 | OK | fonts | tak |
| 4 | mobile | /artykuly | 1 | 284 | 0.0003 | 421.40 | OK | fonts | tak |
| 5 | mobile | /artykuly | 2 | 288 | 0.0003 | 421.40 | OK | fonts | tak |
| 6 | mobile | /artykuly | 3 | 292 | 0.0003 | 421.40 | OK | fonts | tak |
| 7 | mobile | /artykuly/publikacja-alfa | 1 | 324 | 0.0304 | 458.84 | OK | fonts | tak |
| 8 | mobile | /artykuly/publikacja-alfa | 2 | 308 | 0.0304 | 458.84 | OK | fonts | tak |
| 9 | mobile | /artykuly/publikacja-alfa | 3 | 308 | 0.0304 | 458.84 | OK | fonts | tak |
| 10 | mobile | /laboratorium | 1 | 292 | 0.0007 | 386.56 | OK | fonts | tak |
| 11 | mobile | /laboratorium | 2 | 288 | 0.0007 | 386.56 | OK | fonts | tak |
| 12 | mobile | /laboratorium | 3 | 296 | 0.0007 | 386.56 | OK | fonts | tak |
| 13 | desktop | / | 1 | 64 | 0.0013 | 422.11 | OK | fonts | tak |
| 14 | desktop | / | 2 | 68 | 0.0013 | 422.11 | OK | fonts | tak |
| 15 | desktop | / | 3 | 72 | 0.0013 | 422.11 | OK | fonts | tak |
| 16 | desktop | /artykuly | 1 | 72 | 0.0013 | 430.22 | OK | fonts | tak |
| 17 | desktop | /artykuly | 2 | 68 | 0.0012 | 430.22 | OK | fonts | tak |
| 18 | desktop | /artykuly | 3 | 76 | 0.0012 | 430.22 | OK | fonts | tak |
| 19 | desktop | /artykuly/publikacja-alfa | 1 | 72 | 0.0013 | 464.66 | OK | fonts | tak |
| 20 | desktop | /artykuly/publikacja-alfa | 2 | 68 | 0.0013 | 464.66 | OK | fonts | tak |
| 21 | desktop | /artykuly/publikacja-alfa | 3 | 68 | 0.0013 | 464.66 | OK | fonts | tak |
| 22 | desktop | /laboratorium | 1 | 76 | 0.0015 | 421.84 | OK | fonts | tak |
| 23 | desktop | /laboratorium | 2 | 76 | 0.0015 | 421.84 | OK | fonts | tak |
| 24 | desktop | /laboratorium | 3 | 68 | 0.0015 | 421.84 | OK | fonts | tak |

Pełny JSON: `docs/evidence/us25-cold-loads.json`.

- **Spotlight UI (katalog perf):** 81 ms od otwarcia do pierwszego widocznego wyniku (desktop, token t05).

## AC25-N · N10 i N11

- **N10:** przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + Vitest `tests/us25-perf-negative.test.ts`).
- **N11 powtórki:** prób z powtórką budżetu: **24**; prób z naruszeniem po pomiarze (w tym po powtórce): **24**. Powtórka wykonuje drugie zimne wejście w tych samych warunkach CPU/sieci.

### Budżet transferu wejścia (N11 — robocze limity, KiB)

| Koszyk | Limit roboczy | mobile `/` mediana | desktop `/` mediana |
|---|---:|---:|---:|
| JavaScript | 200 | 148.39 | 174.76 |
| CSS | 50 | 11.50 | 11.50 |
| Fonty | 150 | 213.09 | 213.09 |
| Obrazy (hero/wpisy) | 250 / 450 | 1.70 | 3.16 |
| **Suma zasobów** | — | 391.42 | 422.11 |

### Kalibracja indeksu Spotlight (N11)

- Katalog **500** wpisów: rozmiar indeksu **342.71 KiB** (roboczy limit pierwszego otwarcia: **150 KiB**) — wymaga kalibracji / akceptacji właściciela przed egzekwowaniem; nie blokuje wydania MVP.

## AC25-B · Skala katalogu (N12)

| Wpisy | Slugi zgodne (katalog = indeks = mapa XML) | Budowa katalogu (ms) | Mapa XML `/artykuly/` | Indeks (KiB) | Czas do wyników (ms) | Trafienia |
|---:|---|---:|---:|---:|---:|---:|
| 3 | tak (3) | 32 | 3 | 1.36 | 21.436 (fetch 21.12 + parse 0.015 + zapytanie 0.301) | 2 |
| 50 | tak (50) | 103 | 50 | 34.03 | 6.722 (fetch 6.46 + parse 0.067 + zapytanie 0.195) | 50 |
| 500 | tak (500) | 556 | 500 | 342.71 | 7.008 (fetch 5.167 + parse 0.437 + zapytanie 1.404) | 500 |

Czas do wyników: HTTP pobranie indeksu, parse JSON i `searchIndexRecords` (izolowany serwer w `benchmark-catalog-scale.mjs`).

Źródło JSON: `docs/evidence/us25-scale-benchmark.json`.

