# US24 · Dostępność i układ — protokół N01–N08

**Identyfikator:** SEL-250 · **Sprint:** S4 · **Data protokołu:** 2026-12-20 · **Gałąź:** `cursor/us24-accessibility-layout-7f7a` · **Commit:** `a7847ec`

## Zakres i środowisko

| Element | Wartość |
|---|---|
| Kompilacja testowa `test:release` | `CONTENT_POSTS_DIR=tests/fixtures/t05-posts`, `CONTENT_TODAY=2026-12-20` |
| Przeglądarka automatyczna | Chromium (Playwright 1.66), projekt `release` |
| Motywy | Jasny (`data-theme` usunięty) i ciemny (`data-theme="dark"`) |
| Trasy publiczne | `/`, `/artykuly`, `/artykuly/publikacja-alfa`, `/laboratorium`, `/o-mnie`, `/polityka-prywatnosci`, `/nie-istnieje-404` |
| Czytnik ekranu (zakres ręczny) | VoiceOver + Safari, NVDA + Firefox — **nie wykonano w tym przebiegu agenta**; N02 wskazuje zakres do uzupełnienia przez Sebastiana |

Dowody automatyczne: `tests/us24-dostepnosc-uklad.spec.ts`, `tests/us24-accessibility-negative.test.ts`, `src/features/accessibility/*`.

## N01 · WCAG 2.2 poziom A i AA

| Obszar | Metoda | Wynik |
|---|---|---|
| Skan `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa`) | **7 tras × 2 motywy = 14 przebiegów** | **0 naruszeń** |
| Macierz kryteriów poniżej | axe + pomiary US24 + pozycje ręczne | Zgodne / częściowe / N/A z uzasadnieniem |

### Macierz WCAG 2.2 · poziom A i AA (strona publiczna)

Statusy: **Z** zgodne (dowód w CI lub pomiar), **C** częściowe (automatyka OK, brak czytnika fizycznego), **R** wymaga ręcznej próby na urządzeniu, **N** nie dotyczy witryny statycznej.

| Kryterium | Status | Dowód / uwaga |
|---|---|---|
| 1.1.1 Non-text Content | Z | `alt` okładek/portretu; axe na 14 przebiegach |
| 1.2.1–1.2.5 Audio/Video | N | Brak osadzonych mediów czasowych |
| 1.3.1 Info and Relationships | Z | Landmarky (`header`, `main#tresc`, `footer`, `nav`) — US24 N02 |
| 1.3.2 Meaningful Sequence | Z | Kolejność DOM = kolejność wizualna (SSR) |
| 1.3.3 Sensory Characteristics | Z | Instrukcje bez wyłącznego „zobacz położenie” |
| 1.3.4 Orientation | C | N06 emuluje 390×844 ↔ 844×390; fizyczny obrót — R przed US32 |
| 1.3.5 Identify Input Purpose | N | Brak pól osobowych |
| 1.4.1 Use of Color | Z | Błąd archiwum: `role=alert` + przycisk ponowienia (T02) |
| 1.4.2 Audio Control | N | Brak autoodtwarzania |
| 1.4.3 Contrast (Minimum) | Z | `sampleKeyContrastPairs` multi-trasa, oba motywy (N03) |
| 1.4.4 Resize Text | Z | 200% + 1.4.12 przy 320 px, `documentElement.scrollWidth` (N04) |
| 1.4.5 Images of Text | N | Logo tekstowe jako HTML, portret rastrowy WebP |
| 1.4.10 Reflow | Z | N04 + macierz szerokości bez overflow dokumentu |
| 1.4.11 Non-text Contrast | Z | Obramowania `select` i fokus UI ≥ 3:1 (N03, `requirement: ui`) |
| 1.4.12 Text Spacing | Z | Nadpisanie 1.4.12 w Playwright + N04 |
| 1.4.13 Content on Hover/Focus | Z | Menu/Spotlight: Escape, fokus widoczny — N02 |
| 2.1.1 Keyboard | Z | Skip link, menu, Spotlight, filtry — N02; reduced motion + filtry N04 |
| 2.1.2 No Keyboard Trap | Z | Pułapka tylko w AC24-N (behawioralny Tab); produkcja — axe 0× `keyboard-trap` |
| 2.1.4 Character Key Shortcuts | Z | Ctrl/Cmd+K do Spotlight — nie pojedynczy znak bez modyfikatora |
| 2.2.1 Timing Adjustable | N | Brak limitów czasu |
| 2.2.2 Pause, Stop, Hide | N | Brak auto-animacji informacyjnych > 5 s |
| 2.3.1 Three Flashes | N | Brak migotania |
| 2.4.1 Bypass Blocks | Z | „Przejdź do treści” → `#tresc` |
| 2.4.2 Page Titled | Z | axe `document-title` |
| 2.4.3 Focus Order | Z | Tab na 404, menu, Spotlight |
| 2.4.4 Link Purpose | Z | axe linków na trasach publicznych |
| 2.4.5 Multiple Ways | Z | Nawigacja + archiwum + wyszukiwarka |
| 2.4.6 Headings and Labels | Z | Jedno `h1` na stronę; etykiety filtrów |
| 2.4.7 Focus Visible | Z | `assertFocusVisibleOutline` |
| 2.4.11 Focus Not Obscured (AA) | R | Wymaga scenariusza klawiaturowego na urządzeniu |
| 2.5.1 Pointer Gestures | N | Brak ścieżek wielopunktowych |
| 2.5.2 Pointer Cancellation | Z | Akcje `mouseup` na linkach/przyciskach standardowych |
| 2.5.3 Label in Name | Z | `aria-label` / widoczny tekst przycisków ikonowych |
| 2.5.4 Motion Actuation | N | Brak sterowania ruchem urządzenia |
| 2.5.7 Dragging Movements | N | Brak przeciągania wymaganego do działania |
| 2.5.8 Target Size (Minimum) | Z | `measureIconControlSizes` 390 px + 1200 px (N03) |
| 3.1.1 Language of Page | Z | `lang="pl"` |
| 3.1.2 Language of Parts | N | Treść głównie PL bez obcojęzycznych cytatów wymagających `lang` |
| 3.2.1 On Focus | Z | Zmiana fokusu nie nawiguje |
| 3.2.2 On Input | Z | Filtry: `replace` bez utraty kontekstu (N06) |
| 3.2.3 Consistent Navigation | Z | `SiteHeader` na trasach |
| 3.2.4 Consistent Identification | Z | Jednolite `data-testid` / role |
| 3.2.6 Consistent Help | N | Brak osobnego kanału „pomoc” poza nawigacją |
| 3.3.1 Error Identification | Z | Alert archiwum |
| 3.3.2 Labels or Instructions | Z | Filtry opisane etykietą |
| 3.3.3 Error Suggestion | C | Komunikat błędu + ponów (Treść ręczna) |
| 3.3.4 Error Prevention | N | Brak transakcji prawnych |
| 4.1.2 Name, Role, Value | Z | axe ARIA |
| 4.1.3 Status Messages | C | `archive-status` — ogłoszenia SR do potwierdzenia NVDA/VO |

## N02 · T01–T04 i T07

| Scenariusz | Automatyzacja Chromium | Zakres ręczny czytnika |
|---|---|---|
| T01 — skip, menu, fokus | US24 + `navigation.spec.ts` | Ogłoszenia na iOS/Android — **oczekuje** |
| T02 — filtry, alert | `role=alert` po awarii API | Ogłoszenie liczby wyników — **oczekuje** |
| T03/T04 — Spotlight | US24 + `us22-spotlight.spec.ts` | Frazy w NVDA/VoiceOver — **oczekuje** |
| T07 — stopka, 404 | US24 landmarky | Polityka na telefonie — **oczekuje** |

**Wynik automatyczny:** zaliczony (częściowy). **Pełny N02:** oznaczony w CSV jako częściowy do US32.

## N03 · Kontrast i cele 44×44 px

- Kontrast: 5 tras × 2 motywy, pary `main` / `h1` / meta czytania / link / `select` (UI) / przycisk nagłówka (`sampleKeyContrastPairs`).
- Cele dotykowe: **390 px** (menu + Spotlight + przełącznik motywu) i **1200 px** (desktop) — każda widoczna kontrolka ≥ 44×44 px.

## N04 · Powiększenie 200%, 1.4.12, reduced motion

| Próba | Wynik |
|---|---|
| 200% + 1.4.12 na `/artykuly` i artykule przy 320 px | `document.documentElement.scrollWidth ≤ innerWidth + 1`; pasek nagłówka i `select` w viewport |
| `prefers-reduced-motion: reduce` | Menu, **filtry archiwum**, Spotlight operacyjne |
| Poprawki układu | Zawijanie logo (`SiteHeader`); siatka filtrów `minmax(min(100%, 9rem), 1fr)`; `main { min-width: 0 }`; **bez** `html { overflow-x: clip }` |

## N05 · Q02 — kolumny i szerokości

Izolowany katalog **12 wpisów** (8 explainer + 4 eksperyment `series: laboratory`) — `prepareUs24LayoutCatalog()`:

| Szerokość CSS | Kolumny archiwum | Laboratorium `.z-lab` |
|---:|---:|---|
| 320–760 | 1 | ≤ 2 (wymuszone na każdej szerokości Q02) |
| 761–1023 | 2 | ≤ 2 |
| 1024+ | 3 | ≤ 2 |

Osobna próba **3 wpisy** → `data-count="2"`: max 2 kolumny renderowane przy 761–1440 px.

Szerokości: `[data-testid="site-header-bar"]` i `main#tresc` ∈ (0, 1216]; przy 3440 px ≥ 1100 px; kolumna lektury `[data-testid="article-reading-header|body"]` ∈ (0, 720] na stronie artykułu — **brak elementu = błąd testu**.

## N06 · Obrót i stan

- Zwężenie 390→760 px: URL filtrów, motyw, `scrollY` zachowane.
- Orientacja 390×844 ↔ 844×390: fraza Spotlight zachowana między otwarciami; pozycja scroll artykułu > 0 po resize.
- **Nagranie na urządzeniu fizycznym:** oczekuje (CSV: Zaliczony (emulacja)).

## N07 · Typografia

Playfair Display (`main h1`), Inter (interfejs) i Lora (treść artykułu) — oba motywy, **320 i 1024 px**. Hasło hero bez nachodzenia na portret; tytuł artykułu mieści się w szerokości viewport. Po PR #33 wymagany ponowny odczyt krojów Hybrid Editorial.

## N08 · Portret hero i „O mnie”

| Kontrola | Wynik |
|---|---|
| `src` | `/images/sebastian-portrait.webp` |
| Atrybuty | 600 × 600 |
| `filter` | `none` |
| PNG light vs dark (inset 2 px) | 0 px różnicy |

## AC24-N · Próba kontrolna

- Kontrast: pomiar RGB z fixture `#low-contrast` → ratio &lt; 4,5:1 → `gateFromContrastSamples` blokuje.
- Pułapka: listener `Tab` w `#trap` → `probeTabTrapBlocksExit` → `gateFromFocusTrapProbe` blokuje.
- Vitest: syntetyczne naruszenie axe + probe bez hardcoded `ratio: 1.6` ani regexu markup.

## Polecenia weryfikacji (ten PR)

```bash
npm run check
npm run build
npm run test:release
npm audit --omit=dev
npx playwright test tests/us24-dostepnosc-uklad.spec.ts
```

## Tabela odbioru AC24

| ID | Wynik | Uwagi |
|---|---|---|
| **AC24-P** | Zaliczony (automatyka) | Czytnik / urządzenie przed US32 |
| **AC24-N** | Zaliczony | Pomiar kontrastu + Tab behawioralny |
| **AC24-B** | Zaliczony | 12-wpisowy katalog lab + para 3 wpisy |

**Podpis odbioru manualnego (czytniki / urządzenia):** _oczekuje na Sebastiana Zakrzewskiego przed US32._