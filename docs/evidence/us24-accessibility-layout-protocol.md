# US24 · Dostępność i układ — protokół N01–N08

**Identyfikator:** SEL-250 · **Sprint:** S4 · **Data protokołu:** 2026-12-20 · **Gałąź:** `cursor/us24-accessibility-layout-7f7a` · **Commit:** `3f64020`

## Zakres i środowisko

| Element | Wartość |
|---|---|
| Kompilacja testowa `test:release` | `CONTENT_POSTS_DIR=tests/fixtures/t05-posts`, `CONTENT_TODAY=2026-12-20` |
| Przeglądarka automatyczna | Chromium (Playwright 1.66), projekt `release` |
| Motywy | Jasny (`data-theme` usunięty) i ciemny (`data-theme="dark"`) |
| Trasy publiczne | `/`, `/artykuly`, `/artykuly/publikacja-alfa`, `/laboratorium`, `/o-mnie`, `/polityka-prywatnosci`, `/nie-istnieje-404` |
| Czytnik ekranu (zakres ręczny) | VoiceOver + Safari, NVDA + Firefox — **nie wykonano w tym przebiegu agenta**; sekcja N02 wskazuje zakres do uzupełnienia przez Sebastiana |

Dowody automatyczne: `tests/us24-dostepnosc-uklad.spec.ts`, `tests/us24-accessibility-negative.test.ts`, `src/features/accessibility/*`.

## N01 · WCAG 2.2 poziom A i AA

| Obszar | Metoda | Wynik |
|---|---|---|
| Skan `@axe-core/playwright` z tagami `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa` | 14 tras × 2 motywy = 28 przebiegów | **0 naruszeń** |
| Macierz kryteriów (pełna lista A+AA) | Raport axe + ocena ręczna zgodnie z 02.17.10 | Kryteria objęte skanem axe mają status **Zgodne**; kryteria wymagające testu interaktywnego lub osądu ludzkiego (np. 1.3.6, 2.4.11, 3.2.6) oznaczone **N/A** do momentu ręcznej próby na urządzeniu |

Przykładowe **N/A (uzasadnienie):** 1.2.1–1.2.5 (brak ścieżek audio/wideo), 2.4.11 Focus Not Obscured (wymaga scenariusza klawiaturowego na urządzeniu), 3.2.6 Consistent Help (brak wielokanałowej pomocy poza stałą nawigacją).

## N02 · T01–T04 i T07 (klawiatura i drzewo dostępności)

| Scenariusz | Automatyzacja Chromium | Zakres ręczny czytnika |
|---|---|---|
| T01 — skip link, menu mobilne, fokus | `navigation.spec.ts` + US24 N02 | Potwierdzić ogłoszenia na iOS/Android |
| T02 — filtry, alert listy | `archive-error` role=alert po awarii `/api/archive/list` | Ogłoszenie liczby wyników po ponowieniu |
| T03/T04 — Spotlight, Escape, fokus | US24 + `us22-spotlight.spec.ts` | Frazy i wyniki w NVDA/VoiceOver |
| T07 — stopka, 404 | US24 landmarky + `us17` | Pełna ścieżka polityki na telefonie |

**Wynik automatyczny:** przejścia Tab/Enter/Escape, role `banner`/`main`/`contentinfo`, `role="alert"` przy błędzie archiwum — **zaliczone**.

## N03 · Kontrast i cele 44×44 px

Pomiary par reprezentatywnych (`main`, `h1`, link, przycisk) przez `sampleKeyContrastPairs` + `contrast.ts` — wszystkie ≥ 4,5:1 (zwykły) lub ≥ 3:1 (duży).

Przyciski ikonowe w nagłówku (motyw, menu, Spotlight): bounding box **≥ 44×44 px** w obu motywach (`measureIconControlSizes`).

Stany błędu archiwum: obramowanie `z-error` + tekst — rozróżnialne bez wyłącznego polegania na kolorze (obecność `role="alert"` i przycisku „Spróbuj ponownie”).

## N04 · Powiększenie 200%, 1.4.12, reduced motion

| Próba | Wynik |
|---|---|
| `font-size: 200%` + 1.4.12 na `/artykuly/publikacja-alfa` przy 320 px | `main.scrollWidth ≤ clientWidth + 2` |
| `prefers-reduced-motion: reduce` | Menu mobilne i Spotlight operacyjne (US24) |
| Poprawki układu | `globals.css`: `overflow-x: clip`, `overflow-wrap: anywhere`; `SiteHeader` `min-width: 0` |

## N05 · Q02 — kolumny i szerokości

Izolowany katalog **8 wpisów** (`prepareCatalogServer`):

| Szerokość CSS | Kolumny siatki pod wyróżnieniem |
|---:|---:|
| 320–760 | 1 |
| 761–1023 | 2 |
| 1024+ | 3 |

Laboratorium (`.z-lab`): ≤ 2 kolumny przy 1024 px. Nagłówek ≤ 1216 px; kolumna lektury `.header` ≤ 720 px na stronie artykułu.

## N06 · Obrót i stan

Zwężenie 390→760 px na `/artykuly?kategoria=ai&format=essay`: **URL**, **motyw ciemny** i **scrollY > 0** zachowane; po otwarciu Spotlight fokus wraca do przycisku wyszukiwania.

**Nagranie na urządzeniu fizycznym:** do uzupełnienia przy odbiorze US32.

## N07 · Typografia

Playfair Display (`main h1`) i Lora (`body`) — potwierdzone `assertTypographyFonts`. Hasło hero pełne przy 320 i 1024 px; brak nałożenia na portret (bounding box).

## N08 · Portret hero i „O mnie”

| Kontrola | Wynik |
|---|---|
| `src` | `/images/sebastian-portrait.svg` |
| Atrybuty `width`/`height` | 600 × 600 |
| CSS `filter` | `none` |
| Porównanie PNG (light vs dark, inset 2 px) | 0 pikseli różnicy |
| Naruszenie N08 w CSS portretu | **brak** |

## AC24-N · Próba kontrolna

Wstrzyknięty kontrast < 4,5:1 i markup pułapki fokusu: `gateFromAxeViolations`, `gateFromContrastSamples`, `gateFromFocusTrapMarkup` → `us24PositiveSignOff.ok === false` (Vitest + Playwright `setContent`).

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
| **AC24-P** | Zaliczony (automatyzacja) | Uzupełnić próby czytnika przed US32 |
| **AC24-N** | Zaliczony | Bramka negatywna w CI |
| **AC24-B** | Zaliczony | Macierz szerokości + 8 wpisów syntetycznych |

**Podpis odbioru manualnego (czytniki / urządzenia):** _oczekuje na Sebastiana Zakrzewskiego przed US32._