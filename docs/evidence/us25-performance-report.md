# US25 · Raport wydajności i skali

Wygenerowano: 2026-12-20T05:31:17.669Z

## AC25-P · 24 zimne wejścia (N09)

| Profil | Trasa | Mediana LCP (ms) | Mediana CLS | Mediana transfer (KiB) | Porównanie z bazą |
|---|---|---:|---:|---:|---|
| mobile | / | 140 | 0.0000 | 297.84 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| mobile | /artykuly | 124 | 0.0000 | 295.69 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| mobile | /artykuly/publikacja-alfa | 132 | 0.0000 | 297.96 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| mobile | /laboratorium | 124 | 0.0000 | 265.82 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| desktop | / | 56 | 0.0000 | 303.66 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| desktop | /artykuly | 68 | 0.0000 | 307.49 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| desktop | /artykuly/publikacja-alfa | 56 | 0.0000 | 305.29 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |
| desktop | /laboratorium | 56 | 0.0000 | 303.61 | ΔLCP — ms, ΔCLS 0, Δtransfer 0 KiB |

Surowe próbki: `docs/evidence/us25-cold-loads.json`.

## AC25-N · N10 i N11

- N10: przed otwarciem Spotlight wymagane **0 żądań** `/search/index.<hash>.json` (Playwright + testy Vitest `tests/us25-perf-negative.test.ts`).
- N11: przekroczenie roboczego budżetu transferu powtarzane w tej samej sesji; przy drugim przekroczeniu wpis trafia do raportu kalibracji (nie blokuje wydania do akceptacji progów).

## AC25-B · Skala katalogu (N12)

| Wpisy publiczne | Slugi (katalog = indeks = mapa) | Czas budowy katalogu (ms) | Indeks (KiB) | Zapytanie (ms) | Trafienia |
|---:|---|---:|---:|---:|---:|
| 3 | zgodne (3) | 32 | 1.19 | 0.581 | 2 |
| 50 | zgodne (50) | 108 | 34.03 | 0.179 | 50 |
| 500 | zgodne (500) | 550 | 342.71 | 1.418 | 500 |

Źródło: `docs/evidence/us25-scale-benchmark.json` (katalogi syntetyczne wyłącznie w katalogu tymczasowym).

