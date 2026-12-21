# US31 · Materiały premierowe — protokół gotowości

**Identyfikator:** SEL-260 · **Data protokołu:** 2026-12-20 · **Gałąź:** `cursor/us31-premiere-materials-3857` · **PR:** [#26](https://github.com/SebastianZakrzewski/zakrzewski.ai/pull/26)

## Zakres

Trzy publikacje startowe z PRD §3, portret autora (`public/images/sebastian-portrait.webp`, 1200×1500), okładki editorialne 1600×1200, prawa, kanał kontaktu oraz bramka `npm run check-premiere-readiness` (także w `npm run check`). Katalog `src/features/content/generated/` budowany wyłącznie z `content/posts` (`npm run build:content`).

## Rejestr publikacji premierowych

| Slug | Tytuł | Format / seria | Data publikacji | Źródła zewnętrzne |
|---|---|---|---|---|
| `czy-maszyna-wie-co-mowi` | Czy maszyna wie, co mówi? | Wyjaśnienie · AI | 2026-12-17 | Bender i in. (ACM 2021), GPT-4 report (arXiv) |
| `kiedy-chatbot-staje-sie-agentem` | Kiedy chatbot staje się agentem? | Eksperyment · Laboratorium · **etap plan** | 2026-12-18 | — (plan bez wyników) |
| `ile-kosztuje-jedna-odpowiedz-ai` | Ile kosztuje jedna odpowiedź AI? | Analiza · Biznes | 2026-12-19 | OpenAI API pricing |

Treść „humor”: jawne sekcje **Wariant 1** i **Wariant 2** z przykładowymi odpowiedziami modelu. Treść „koszt”: stawki **USD** ($2,50 / $10,00 za 1 mln tokenów wejścia/wyjścia) + przeliczenie **1 USD = 4,00 PLN**.

## Portret autora (N08)

| Element | Ścieżka | Status w repo |
|---|---|---|
| Wyświetlany (hero + „O mnie”) | `public/images/sebastian-portrait.webp` | Tak — zdjęcie autora 1200×1500, kadr CSS 1:1 od góry, **bez filtrów CSS** w `AuthorPortrait.module.css` |
| Opcjonalny raster studyjny, minimum 1200 px | `public/images/sebastian-portrait-1200.png` | **Nie commitujemy placeholdera.** Jeśli plik istnieje, bramka sprawdza minimum 1200 px. Portret publikacyjny pozostaje `sebastian-portrait.webp` 1200 × 1500. |

Procedura zastępcza: po dodaniu pliku uruchom `CONTENT_TODAY=<data> npm run check-premiere-readiness` i zaktualizuj ten protokół (wymiary EXIF / potwierdzenie praw).

## Rejestr praw — okładki

| Wpis | Plik | `cover.alt` (skrót) |
|---|---|---|
| Humor | `content/posts/czy-maszyna-wie-co-mowi/okladka.png` | Dwa białe prostokąty u góry, pasek i ciemny pas u dołu |
| Laboratorium | `content/posts/kiedy-chatbot-staje-sie-agentem/okladka.png` | Siatka kalendarza po prawej, pionowe kreski po lewej |
| Koszt | `content/posts/ile-kosztuje-jedna-odpowiedz-ai/okladka.png` | Cztery zielone słupki wykresu i oś u dołu |

Regeneracja okładek: `node scripts/generate-premiere-assets.mjs` (1600×1200 PNG).

## Weryfikacja wymiarów i kadru

| Zasób | Wymiary | `coverCrop` |
|---|---:|---|
| Portret WebP `sebastian-portrait.webp` | 1200 × 1500 | kadr 1∶1, `object-position: center top` |
| Okładki ×3 | 1600 × 1200 | Zgodne z `cover.coverCrop` w MDX |

## Automatyczna bramka (AC31-N)

Odrzuca m.in.: `TODO`, `FIXME`, `TBD`, `lorem ipsum`, `placeholder`, `do uzupełnienia`; wymaga **Wariant 1** i **Wariant 2** w artykule o humorze; weryfikuje e-mail kontaktu.

| Polecenie |
|---|
| `CONTENT_TODAY=2026-12-20 npm run build:content` |
| `CONTENT_TODAY=2026-12-20 npm run check-premiere-readiness` |
| `CONTENT_TODAY=2026-12-20 npm run check` |

Potwierdzenie braku importów fixture: `rg 'tests/fixtures' src/features/content/generated/` → brak trafień.

## Tabela odbioru AC31

| ID | Wynik | Uwagi |
|---|---|---|
| **AC31-P** | Do podpisu Sebastiana | Treści i grafiki zaktualizowane w PR #26 |
| **AC31-N** | Automatyka + Vitest | Placeholdery, warianty żartu, kontakt |
| **AC31-B** | Okładki + opcjonalny raster portretu | Test 1599 px; PNG portretu po drop-in |

**Podpis autora (AC31-P):** _oczekuje na Sebastiana Zakrzewskiego przed premierą (US32)._