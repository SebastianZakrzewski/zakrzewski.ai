# zakrzewski.ai

Prywatny projekt Sebastiana Zakrzewskiego. Wygląd serwisu opisuje Hybrid Editorial Design: tokeny w `src/design/tokens.json`, kroje Playfair Display, Inter i Lora, kontener do 1216 px oraz portret `public/images/sebastian-portrait.webp`. Makiety wzorcowe leżą w `docs/makiety/hybrid-editorial/`. Projekt nie zawiera prywatnych wpisów ani danych dostępowych.

## Lokalnie

Użyj Node.js 24 i npm. W katalogu głównym wykonaj kolejno

```sh
npm ci
npm run check
npm run dev
```

Otwórz [podgląd lokalny](http://127.0.0.1:3000). Zatrzymaj serwer przed kompilacją. Nie są wymagane klucze usług. Przy testach wydania Playwright sam uruchamia serwer na interfejsie lokalnym na porcie 3199.

```sh
npx playwright install chromium
npm run build
npm run test:release
```

Jeśli Chromium jest już dostępny, można podać jego pełną ścieżkę w zmiennej CHROMIUM_PATH. Budowa używa webpacka oraz lokalnego modułu MDX z src/app. Kontrola PR i gałęzi main w [GitHub Actions](.github/workflows/checks.yml) nie wdraża projektu.

## Granice podglądu

- Znacznik i nagłówek noindex ograniczają indeksowanie. Przed podłączeniem hostingu włącz ochronę dostępu do podglądu. Nie publikuj go jako produkcji.
- Katalog content/posts jest pusty. Skrypt check-content waliduje metadane MDX bez wykonywania wpisu, dopuszcza poprawne publikacje do katalogu publicznego i zatrzymuje wydanie przy błędzie. W repozytorium mogą znajdować się wyłącznie zaufane źródła MDX.
- Kontrole startowe obejmują format, lint, typy, tokeny, czas lektury, HTML bez JS oraz odpowiedzi 404. Testy T01–T08, pełny zakres 04.9 i test:perf dotyczą kolejnych sprintów. Pierwszy podgląd nie stanowi odbioru MVP.
- Po utworzeniu prywatnego repozytorium potwierdź właściciela, wymagane kontrole PR, MFA, ochronę gałęzi main i rzeczywisty wynik CI. Zmiany wprowadzaj w osobnej gałęzi. Sebastian zatwierdza scalenie.

## Dokumentacja

Zacznij od [AGENTS.md](AGENTS.md), [brandbooka](docs/zakrzewski-ai-brandbook.md), [roadmapy](docs/zakrzewski-ai-roadmapa-implementacji.md) oraz [planu sprintów](docs/zakrzewski-ai-plan-sprintow.csv). Tokeny znajdują się w `src/design`, makiety Hybrid Editorial w `docs/makiety/hybrid-editorial/`. Pierwsza para niezależnych zadań obejmuje walidację wpisu US01 i nawigację US05.
