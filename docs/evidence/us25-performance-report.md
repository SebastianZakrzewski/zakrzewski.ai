# US25 · Raport wydajności i skali

Wygenerowano: 2026-12-21T11:59:29.564Z

### Profil pomiarowy N09 (CPU + sieć)

- **mobile** · 390×844 px · CPU ×4 · mobilny · ~1,5 Mb/s down, 40 ms RTT
- **desktop** · 1200×900 px · CPU ×1 · desktop · 20 Mb/s down, 5 ms RTT

## AC25-P · 24 zimne wejścia (N09)

| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |
|---|---|---:|---:|---:|---|
| mobile | / | 292 | 0.0009 | 391.20 | ΔLCP 24 ms, ΔCLS -0.0003, Δtransfer 118.29 KiB |
| mobile | /artykuly | 300 | 0.0003 | 421.15 | ΔLCP 20 ms, ΔCLS -0.1239, Δtransfer 124.62 KiB |
| mobile | /artykuly/publikacja-alfa | 308 | 0.0299 | 491.44 | ΔLCP 24 ms, ΔCLS -0.0092, Δtransfer 216.53 KiB |
| mobile | /laboratorium | 292 | 0.0007 | 386.35 | ΔLCP 32 ms, ΔCLS -0.0159, Δtransfer 119.57 KiB |
| desktop | / | 72 | 0.0014 | 421.87 | ΔLCP 8 ms, ΔCLS -0.0001, Δtransfer 117.25 KiB |
| desktop | /artykuly | 72 | 0.0012 | 429.96 | ΔLCP 4 ms, ΔCLS -0.0004, Δtransfer 121.62 KiB |
| desktop | /artykuly/publikacja-alfa | 68 | 0.0013 | 497.25 | ΔLCP 4 ms, ΔCLS -0.0002, Δtransfer 189.12 KiB |
| desktop | /laboratorium | 72 | 0.0015 | 421.63 | ΔLCP 4 ms, ΔCLS 0.0002, Δtransfer 117.05 KiB |

### Surowe próby (24 zimne wejścia)

| # | Profil | Trasa | Próba | LCP (ms) | CLS | Transfer (KiB) | N10 | N11 naruszenia | Powtórka |
|---:|---|---|---:|---:|---:|---:|:---:|---|:---:|
| 1 | mobile | / | 1 | 288 | 0.0009 | 391.20 | OK | fonts | tak |
| 2 | mobile | / | 2 | 300 | 0.0009 | 391.20 | OK | fonts | tak |
| 3 | mobile | / | 3 | 292 | 0.0009 | 391.20 | OK | fonts | tak |
| 4 | mobile | /artykuly | 1 | 288 | 0.0003 | 421.15 | OK | fonts | tak |
| 5 | mobile | /artykuly | 2 | 300 | 0.0003 | 421.15 | OK | fonts | tak |
| 6 | mobile | /artykuly | 3 | 308 | 0.0003 | 421.15 | OK | fonts | tak |
| 7 | mobile | /artykuly/publikacja-alfa | 1 | 308 | 0.0299 | 491.44 | OK | fonts | tak |
| 8 | mobile | /artykuly/publikacja-alfa | 2 | 308 | 0.0299 | 491.44 | OK | fonts | tak |
| 9 | mobile | /artykuly/publikacja-alfa | 3 | 316 | 0.0299 | 491.44 | OK | fonts | tak |
| 10 | mobile | /laboratorium | 1 | 316 | 0.0007 | 386.35 | OK | fonts | tak |
| 11 | mobile | /laboratorium | 2 | 292 | 0.0007 | 386.35 | OK | fonts | tak |
| 12 | mobile | /laboratorium | 3 | 288 | 0.0007 | 386.35 | OK | fonts | tak |
| 13 | desktop | / | 1 | 72 | 0.0014 | 421.87 | OK | fonts | tak |
| 14 | desktop | / | 2 | 76 | 0.0014 | 421.87 | OK | fonts | tak |
| 15 | desktop | / | 3 | 72 | 0.0014 | 421.87 | OK | fonts | tak |
| 16 | desktop | /artykuly | 1 | 72 | 0.0013 | 429.96 | OK | fonts | tak |
| 17 | desktop | /artykuly | 2 | 68 | 0.0012 | 429.96 | OK | fonts | tak |
| 18 | desktop | /artykuly | 3 | 84 | 0.0012 | 429.96 | OK | fonts | tak |
| 19 | desktop | /artykuly/publikacja-alfa | 1 | 68 | 0.0012 | 497.25 | OK | fonts | tak |
| 20 | desktop | /artykuly/publikacja-alfa | 2 | 76 | 0.0013 | 497.25 | OK | fonts | tak |
| 21 | desktop | /artykuly/publikacja-alfa | 3 | 68 | 0.0013 | 497.25 | OK | fonts | tak |
| 22 | desktop | /laboratorium | 1 | 72 | 0.0015 | 421.62 | OK | fonts | tak |
| 23 | desktop | /laboratorium | 2 | 80 | 0.0015 | 421.63 | OK | fonts | tak |
| 24 | desktop | /laboratorium | 3 | 72 | 0.0015 | 421.63 | OK | fonts | tak |

Pełny JSON: `docs/evidence/us25-cold-loads.json`.

- **Spotlight UI (katalog perf):** 87 ms od otwarcia do pierwszego widocznego wyniku (desktop, token t05).

## AC25-N · N10 i N11

- **N10:** przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + Vitest `tests/us25-perf-negative.test.ts`).
- **N11 powtórki:** prób z powtórką budżetu: **24**; prób z naruszeniem po pomiarze (w tym po powtórce): **24**. Powtórka wykonuje drugie zimne wejście w tych samych warunkach CPU/sieci.

### Budżet transferu wejścia (N11 — robocze limity, KiB)

| Koszyk | Limit roboczy | mobile `/` mediana | desktop `/` mediana |
|---|---:|---:|---:|
| JavaScript | 200 | 148.37 | 174.74 |
| CSS | 50 | 11.36 | 11.36 |
| Fonty | 150 | 213.09 | 213.09 |
| Obrazy (hero/wpisy) | 250 / 450 | 1.70 | 3.16 |
| **Suma zasobów** | — | 391.20 | 421.87 |

### Kalibracja indeksu Spotlight (N11)

- Katalog **500** wpisów: rozmiar indeksu **342.71 KiB** (roboczy limit pierwszego otwarcia: **150 KiB**) — wymaga kalibracji / akceptacji właściciela przed egzekwowaniem; nie blokuje wydania MVP.

## AC25-B · Skala katalogu (N12)

| Wpisy | Slugi zgodne (katalog = indeks = mapa XML) | Budowa katalogu (ms) | Mapa XML `/artykuly/` | Indeks (KiB) | Czas do wyników (ms) | Trafienia |
|---:|---|---:|---:|---:|---:|---:|
| 3 | tak (3) | 33 | 3 | 1.36 | 21.725 (fetch 21.423 + parse 0.015 + zapytanie 0.287) | 2 |
| 50 | tak (50) | 104 | 50 | 34.03 | 7.058 (fetch 6.791 + parse 0.066 + zapytanie 0.201) | 50 |
| 500 | tak (500) | 549 | 500 | 342.71 | 8.858 (fetch 6.485 + parse 0.646 + zapytanie 1.727) | 500 |

Czas do wyników: HTTP pobranie indeksu, parse JSON i `searchIndexRecords` (izolowany serwer w `benchmark-catalog-scale.mjs`).

Źródło JSON: `docs/evidence/us25-scale-benchmark.json`.

