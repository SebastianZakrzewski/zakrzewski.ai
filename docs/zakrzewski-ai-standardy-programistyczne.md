# zakrzewski.ai · Standardy programistyczne

**04.5 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**

Dokument dla programisty, agenta implementującego i osoby sprawdzającej zmianę. Dotyczy repozytorium zakrzewski.ai. [Architektura 04.4](zakrzewski-ai-dokumentacja-techniczna.md) wyznacza granice modułów. [Specyfikacja 04.2](zakrzewski-ai-specyfikacja-funkcjonalna.md) opisuje zachowanie serwisu, a [NFR 04.3](zakrzewski-ai-nfr.md) określa progi i sposób odbioru. W razie konfliktu zapisz rozbieżność w PR i zachowaj zatwierdzone wymaganie.

## 1. Jak zacząć zmianę

1. Wskaż oczekiwany efekt dla czytelnika lub autora, identyfikator wymagania z [PRD](zakrzewski-ai-prd.md) i właściwe wiersze NFR. Sprawdź bieżący stan plików i zachowaj cudze zmiany.
2. Przy poprawce błędu najpierw odtwórz problem. Dodaj najmniejszy test, który go wykrywa. Dla błędu wizualnego zapisz warunki, zrzut i oczekiwany wygląd.
3. Zmień jeden spójny fragment zachowania. W tym samym PR uaktualnij testy, dokumentację kontraktu i wymagane pliki generowane. Porządki niezwiązane z zadaniem zostaw do osobnej zmiany.
4. Najpierw uruchom test zmienionego modułu. Przed przekazaniem do przeglądu sprawdź pełny diff i wykonaj kontrole z sekcji 7. Wskaż, czego nie udało się sprawdzić.

## 2. Nazwy i zapis kodu

| Element | Konwencja | Przykład |
|---|---|---|
| Komponent i styl | PascalCase, pliki obok siebie | `ArticleCard.tsx`, `ArticleCard.module.css` |
| Funkcja i plik pomocniczy | czasownik w camelCase, plik kebab-case | `postHref` w `post-href.ts` |
| Hook | przedrostek use, wyłącznie dla logiki React | `useArchiveReturn` w `use-archive-return.ts` |
| Typ i schemat | PascalCase dla typu, camelCase dla wartości | `PublishedPost`, `publishedPostSchema` |
| Predykat | nazwa pozwala odczytać warunek | `isPublished`, `hasMorePosts` |
| Stała konfiguracyjna | wielkie litery i podkreślenia | `ARCHIVE_PAGE_SIZE`, `WORDS_PER_MINUTE` |
| Test | nazwa badanego modułu lub ścieżki | `reading-time.test.ts`, `archive-return.spec.ts` |

Identyfikatory kodu zapisujemy po angielsku. Teksty dla czytelników, parametry publicznych adresów i dokumentacja projektu pozostają po polsku. Nazwy wymagane przez App Router, np. `page.tsx`, mają pierwszeństwo. Preferuj eksporty nazwane poza plikami, w których framework wymaga domyślnych.

Przyjęte ustawienia Prettier to dwa odstępy, pojedyncze cudzysłowy, brak końcowych średników i szerokość 100 znaków. Formatowanie sprawdzaj w CI bez modyfikacji plików. Wyłącz z formatowania wyniki generatorów, artefakty kompilacji i redakcyjne MDX. MDX przechodzi osobną walidację. Komentarze uzasadniają nietypowe ograniczenia, np. przywracanie fokusu po odsłonięciu karty.

## 3. TypeScript i granice danych

- Utrzymaj `strict`. Parametry URL, dane z pamięci przeglądarki, JSON oraz metadane MDX traktuj na wejściu jako niezaufane. Zawęź typ przed użyciem. Dla metadanych wyprowadź typ ze schematu Zod. Nie utrzymuj drugiej listy kategorii w filtrach.
- Modeluj stan przez warianty rozróżniane polem `status`. Wyniki wyszukiwania mogą być puste wyłącznie po poprawnym przeszukaniu indeksu. Błąd pobrania ma własny wariant i akcję ponowienia.
- Unikaj `any`, podwójnych rzutowań i wymuszania istnienia wartości przez `!`. Dla wyjątku opisz powód i ogranicz go do pojedynczej granicy. Wyłączenie reguły dla całego projektu wymaga osobnego uzasadnienia i przeglądu.
- Używaj `import type` dla samych typów. Funkcje sortowania, normalizacji i wyliczeń przyjmują dane jako argumenty. Nie zmieniaj wejściowych tablic. Datę odniesienia przekazuj do walidatora jawnie, aby testy nie zależały od dnia uruchomienia.

Przykładowy kontrakt wyliczenia czasu lektury po policzeniu słów w treści wpisu

```ts
const WORDS_PER_MINUTE = 200

export function readingMinutes(wordCount: number): number {
  if (!Number.isSafeInteger(wordCount) || wordCount < 0) {
    throw new RangeError('Nieprawidłowa liczba słów')
  }
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))
}
```

Dla 0, 1, 199 i 200 słów oczekujemy jednej minuty, dla 201 i 400 dwóch, a dla 401 trzech. Ułamek i liczba ujemna powodują błąd. Osobny walidator ocenia kompletność publikacji. Karta, artykuł i indeks otrzymują tę samą obliczoną wartość.

## 4. Moduły, renderowanie i publikacje

| Miejsce | Zasada | Jak sprawdzić |
|---|---|---|
| `src/app` | Składa widoki i metadane. Przekazuje slug do katalogu publicznego. | Ten sam nieznany slug zwraca HTTP 404 po bezpośrednim wejściu i odświeżeniu. |
| `src/features/content` | Tylko ten moduł czyta źródła wpisów. Rozdziela publiczne typy, generator i odczyt serwerowy. | Kontrola importów i kompilacja wykrywają próbę użycia czytnika plików w kliencie. |
| `articles` i `laboratory` | Korzystają z tej samej karty i funkcji `postHref`. | Jeden slug zawsze prowadzi do tego samego adresu, również po zmianie planu w wyniki. |
| `search` | Generator pobiera wyłącznie katalog publiczny. Interfejs ładuje indeks przy otwarciu. | Zapis żądań przed otwarciem i po nim, także przy powtórnym otwarciu. |
| `src/components` | Przyjmuje dane i akcje przez props. Nie czyta wpisów i nie importuje tras. | Test komponentu z danymi syntetycznymi. |

Domyślnie renderuj na serwerze. Umieszczaj `'use client'` przy najmniejszym interaktywnym fragmencie. Nie eksportuj z jednego pliku modułów serwerowych i przeglądarkowych. Oznacz serwerowe punkty wejścia aplikacji przez `server-only`. Wspólne funkcje generatora uruchamianego w Node trzymaj poza tymi punktami. W ESLint ogranicz importy między modułami, uwzględniając aliasy i ścieżki względne. Sprawdzaj też zbudowaną aplikację, bo sam lint nie potwierdza zawartości pakietu klienta.

**Publikacja.** Najpierw odczytaj deklarację danych bez wykonywania MDX. Brak statusu oznacza szkic. Nieznany status zatrzymuje budowę. Dopiero po walidacji utwórz jawny rejestr publicznych importów i skopiuj użyte obrazy. Usuń poprzednie wyniki generatora z jego własnego katalogu przed kolejną budową. Test regresji ma objąć również zmianę opublikowanego wpisu z powrotem w szkic. Sprawdź HTML, dane React, pliki klienta, obrazy, RSS, mapę i indeks. Użyj znacznika syntetycznego, bez prywatnych tekstów autora.

## 5. Komponenty i CSS

- Kolory, typografię, odstępy i ruch pobieraj z tokenów Hybrid Editorial w `src/design/tokens.json`. Interfejs składa Inter (`--z-font-ui`), nagłówki Playfair Display (`--z-font-display`), treść artykułu Lora (`--z-font-body`). Gdy brakuje wartości, najpierw sprawdź istniejącą rolę semantyczną. Nową wartość dodaj w `src/design/tokens.json` razem z uzasadnieniem. Uruchom generator, przejrzyj zmiany CSS i TS i sprawdź oba motywy.
- Ogranicz globalne style do podstaw dokumentu, fontów, tokenów i wspólnych ustawień motywu. CSS Modules odpowiadają za lokalny wygląd. Używaj CSS do zmiany układu bez montowania drugiej kopii interaktywnego widoku.
- Zachowaj zdjęcie hero i portret na stronie „O mnie” w oryginalnych kolorach. Przy tej samej szerokości porównaj źródło, kadr i wygląd zdjęcia przed zmianą motywu i po niej. Sprawdź również nakładki i filtry na rodzicach obrazu.
- Użyj linku do nawigacji, przycisku do akcji i widocznego fokusu. Ikona dekoracyjna pozostaje poza nazwą dostępną. Dla przycisku z samą ikoną podaj nazwę po polsku. Zamknięcie Spotlight klawiszem Escape przywraca fokus do elementu otwierającego.
- Zachowaj działające linki do artykułów bez JavaScriptu. Sprawdź obsługę ograniczonego ruchu oraz powiększenie tekstu. Wynik automatycznego skanowania dostępności uzupełnij próbą klawiaturą i czytnikiem według N01–N04.

## 6. Błędy i prywatność

| Sytuacja | Reakcja | Weryfikacja |
|---|---|---|
| Niepoprawna data w publikacji | Przerwij budowę. Podaj plik, pole i regułę, pomiń wartość oraz treść. | Poprzednie wydanie pozostaje dostępne. |
| Nieznana kategoria przy poprawnym formacie | Pomiń kategorię i zachowaj format. | Bezpośrednie wejście i odświeżenie pokazują tę samą listę. |
| Niedostępny indeks | Pokaż „Nie udało się wczytać wyszukiwarki”, przycisk „Spróbuj ponownie” i link do archiwum. Usuń odrzuconą obietnicę z pamięci. | Po przywróceniu indeksu ponowienie działa bez przeładowania. |
| Brak dopasowań | Pokaż pusty wynik i możliwość zmiany frazy. | Brak komunikatu o awarii i zbędnego żądania sieciowego. |
| Niedostępna pamięć przeglądarki | Zachowaj wybór w bieżącym widoku i umożliwiaj dalszą lekturę. | Próba przy zablokowanym odczycie i zapisie. |

W logach operacyjnych ogranicz pola do kodu zdarzenia, etapu, identyfikatora wydania i bezpiecznego wzorca trasy. Nie przesyłaj fraz, surowych URL z parametrami, treści szkiców ani sekretów. Przejrzyj również załączniki CI i zrzuty przed udostępnieniem. Przykładowe konfiguracje mają zawierać wyłącznie jawne wartości testowe.

## 7. Kontrole przed scaleniem

Wybrany zestaw narzędzi obejmuje ESLint, Prettier, TypeScript, Vitest i Playwright. Polecenia npm opisują kontrakt do wdrożenia przy inicjalizacji repozytorium. Obecny pakiet zawiera działające skrypty tokenów.

| Kiedy | Kontrola | Oczekiwany wynik |
|---|---|---|
| Czyste środowisko CI | `npm ci` | Instalacja z wersjonowanego pliku blokady bez jego zmiany. |
| Każdy PR z kodem lub treścią | `npm run check` | Format, lint, granice importów, typy, walidacja MDX, tokeny i testy jednostkowe przechodzą. |
| Po check | `npm run build` | Czysta kompilacja produkcyjna dla danych testowych bez prywatnych źródeł w publicznych wynikach. |
| Na tej samej kompilacji | `npm run test:release` | Działają ścieżki czytelnika, odnośniki bez JS, 404 i RSS. Test izolacji szkicu przechodzi. |
| Zmiana wpływająca na zasoby lub renderowanie i przed wydaniem | `npm run test:perf` | Raport dla czterech tras według N09–N12. Oddziel progi wydania od kalibracji. |
| Podgląd przed wydaniem | Kontrole ręczne i dowody według NFR | Zapisz identyfikator wersji, środowisko, wynik i odnośnik do dowodu w [rejestrze](zakrzewski-ai-odbior-nfr.csv). |

W katalogu tokenów uruchom `node build.mjs --check` i `node test.mjs`. Po zmianie źródła najpierw wykonaj `node build.mjs`. CI sprawdza aktualność wersjonowanych wyników bez ich automatycznej naprawy.

**Przykład testu przeglądarkowego.** Przygotuj osiem publicznych wpisów. Otwórz archiwum bez filtrów. Sprawdź jedno wyróżnienie i sześć zwykłych kart. Kliknij „Pokaż więcej”, otwórz ósmą publikację i wróć historią przeglądarki. Oczekuj ośmiu różnych linków do wpisów w obrębie listy, widocznej ostatniej karty i fokusu na jej linku. Po zmianie filtra sprawdź wyzerowanie porcji. Wybieraj kontrolki według roli i dostępnej nazwy. Czekaj na oczekiwany stan interfejsu zamiast stosować stałe opóźnienie.

## 8. Przegląd kodu i odpowiedzialność agenta

Agent pracuje w granicach zadania. Odczytuje potrzebne sekcje dokumentacji, analizuje stan repozytorium i zgłasza konflikty. Po dwóch nieskutecznych próbach tej samej poprawki zapisuje reprodukcję, wyniki i nową hipotezę przed kolejnym podejściem. Nie obniża progów, nie usuwa testu ani nie aktualizuje wzorcowych zrzutów wyłącznie po to, aby uzyskać zielony wynik.

Przy nowej zależności wyjaśnij potrzebę, miejsce wykonania, wpływ na rozmiar klienta i zmianę pliku blokady. Dla zmian MDX, konfiguracji CI i procesu publikacji wykonaj niezależny przegląd pełnego diffu. Sprawdź możliwość wycofania zmiany oraz wpływ na publiczne adresy. Sebastian zatwierdza podgląd i scalenie. Publikację wykonuje jedna integracja Vercel zgodnie z 04.4. Agent nie publikuje samodzielnie.

### Szablon opisu PR

- **Cel i wymagania** — zachowanie przed zmianą i po niej, identyfikatory PRD i NFR.
- **Zakres** — zmienione moduły, dane i zależności.
- **Dowody** — polecenia z wynikiem, wersja kompilacji, link do podglądu i zrzuty dla zmian wizualnych.
- **Braki** — pominięte kontrole, powód i wpływ na gotowość do wydania.
- **Wycofanie** — ostatnia poprawna wersja i sposób sprawdzenia po powrocie.

Zmiana jest gotowa do scalenia po spełnieniu kryteriów zadania, zaliczeniu wymaganych kontroli i akceptacji przeglądu przez właściciela. Odbiór wydania pozostaje osobną decyzją według 04.3. Pomiar produkcyjny uzupełnia się po wdrożeniu.
