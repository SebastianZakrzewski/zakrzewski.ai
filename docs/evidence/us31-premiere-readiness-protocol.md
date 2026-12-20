# US31 · Materiały premierowe — protokół gotowości

**Identyfikator:** SEL-260 · **Data protokołu:** 2026-12-20 · **Wersja repozytorium:** gałąź PR `cursor/us31-premiere-materials-3857`

## Zakres

Trzy publikacje startowe z PRD §3, portret autora, okładki, prawa, kanał kontaktu oraz automatyczna bramka `scripts/check-premiere-readiness.mjs` (uruchamiana w `npm run check`).

## Rejestr publikacji premierowych

| Slug | Tytuł | Format / seria | Data publikacji | Źródła zewnętrzne |
|---|---|---|---|---|
| `czy-maszyna-wie-co-mowi` | Czy maszyna wie, co mówi? | Wyjaśnienie · AI | 2026-12-17 | Bender i in. (ACM 2021), GPT-4 report (arXiv) |
| `kiedy-chatbot-staje-sie-agentem` | Kiedy chatbot staje się agentem? | Eksperyment · Laboratorium · **etap plan** | 2026-12-18 | — (plan bez wyników) |
| `ile-kosztuje-jedna-odpowiedz-ai` | Ile kosztuje jedna odpowiedź AI? | Analiza · Biznes | 2026-12-19 | OpenAI API pricing |

## Rejestr praw do ilustracji

| Zasób | Ścieżka | Właściciel praw | Atrybucja w MDX (`cover.rights` / portret) |
|---|---|---|---|
| Portret wyświetlany | `public/images/sebastian-portrait.svg` | Sebastian Zakrzewski | Duoton editorial SVG (N08: bez filtrów CSS) |
| Portret źródłowy raster | `public/images/sebastian-portrait-1200.png` | Sebastian Zakrzewski | Weryfikacja AC31-B (1200 × 1200 px) |
| Okładka humor / AI | `content/posts/czy-maszyna-wie-co-mowi/okladka.png` | Sebastian Zakrzewski | Pole `cover.rights` w `index.mdx` |
| Okładka Laboratorium | `content/posts/kiedy-chatbot-staje-sie-agentem/okladka.png` | Sebastian Zakrzewski | Pole `cover.rights` w `index.mdx` |
| Okładka kosztów | `content/posts/ile-kosztuje-jedna-odpowiedz-ai/okladka.png` | Sebastian Zakrzewski | Pole `cover.rights` w `index.mdx` |

## Weryfikacja wymiarów i kadru mobilnego

| Zasób | Wymiary źródła | Minimum AC31-B | `coverCrop` (object-position) | `alt` |
|---|---:|---:|---|---|
| Portret SVG | 1200 × 1200 (viewBox) | 1200 × 1200 | `center` (CSS komponentu) | Opis w SVG `aria-label` |
| Portret PNG | 1200 × 1200 | 1200 × 1200 | — | — |
| Okładka humor | 1600 × 1200 | 1600 × 1200 | `58% 42%` | Niepusty opis na okładce |
| Okładka agent | 1600 × 1200 | 1600 × 1200 | `52% 38%` | Niepusty opis na okładce |
| Okładka koszt | 1600 × 1200 | 1600 × 1200 | `55% 50%` | Niepusty opis na okładce |

Kadrowanie mobilne: karty (`--z-ratio-card` 4∶3) i okładka artykułu (`object-fit: cover` + `coverCrop`) — sprawdzone automatycznie (obecność `coverCrop`) i do wizualnego potwierdzenia N07 przed wydaniem.

## Biogram i kontakt

| Element | Wartość | Status |
|---|---|---|
| E-mail publiczny | `kontakt@zakrzewski.ai` | Zatwierdzony (`author-profile.ts`) |
| Ścieżka kontaktu | `/o-mnie#kontakt` | Zgodna z US16 |
| N08 portret | Ten sam plik SVG na starcie i w biogramie, brak filtrów | Do zrzutów par AC06-B |

## Automatyczna bramka

| Kontrola | Polecenie / test |
|---|---|
| Walidacja MDX + katalog | `node scripts/check-content.mjs` |
| Gotowość premierowa US31 | `node scripts/check-premiere-readiness.mjs` |
| AC31-B brzeg | `tests/us31-premiere-readiness.test.ts` (1599 px) |
| AC31-N negatyw | `tests/us31-premiere-readiness.test.ts` (brak `cover.rights`, brak portretu źródłowego) |
| AC31-P pozytyw | `tests/us31-premiere-readiness.test.ts` (katalog `content/posts`) |

## Tabela odbioru AC31

| ID | Wynik | Dowód | Uwagi |
|---|---|---|---|
| **AC31-P** | Do zatwierdzenia przez Sebastiana | Ten protokół + treści w `content/posts/` | Plan eksperymentu pozostaje `stage: plan` |
| **AC31-N** | Automatyka PASS (symulacja w Vitest) | Testy negatywne + komunikaty `[cover-rights]` / `[contact]` | Ręczna próba: usunięcie `cover.rights` → `check` FAIL |
| **AC31-B** | Automatyka PASS | Wymiary plików + test 1599 px | Komunikat wymaga wymiany okładki |

**Podpis autora (AC31-P):** _oczekuje na Sebastiana Zakrzewskiego przed premierą (US32)._