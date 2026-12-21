# zakrzewski.ai · Strategia testów

**04.9 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**

Celem jest sprawdzenie, czy czytelnik może znaleźć i przeczytać wpis, a autor bezpiecznie opublikować lub wycofać materiał. Strategia opisuje plan. Skrypty aplikacji i konfiguracja CI powstaną po inicjalizacji repozytorium.

## 1. Kto odpowiada za wynik

[Macierz testów](zakrzewski-ai-macierz-testow.csv) zawiera 102 wiersze odpowiadające [kryteriom 04.8](zakrzewski-ai-kryteria-akceptacji.md). Aby przygotować przegląd, wybierz etap, termin i osobę w kolumnie „Ocena ręczna”. Przy zmianie jednej historii wybierz jej trzy AC oraz scenariusze historii zależnych z [04.7](zakrzewski-ai-epiki-i-historie.md).

| Tryb | Liczba | Kto i na jakiej podstawie ocenia |
|---|---:|---|
| Automatyczny | 57 | Skrypt porównuje wynik z oczekiwaniem. Agent przygotowuje próbę, analizuje pierwszą rozbieżność i dołącza raport. |
| Mieszany | 39 | Narzędzie dostarcza pomiar lub zapis przebiegu. Wskazana osoba potwierdza pozostałe warunki na urządzeniu, w raporcie lub podglądzie. Wymagane są obie części. |
| Ręczny | 6 | Sebastian ocenia kompletność wyników eksperymentu, materiały i prawa oraz decyzję o wydaniu. Agent może zebrać dowody. |

Tester oznacza osobę wykonującą próbę, którą może być Sebastian. Nie zakładamy dodatkowego etatu. Sebastian zachowuje akceptację materiałów, istotnych zmian wizualnych, scalenia i publikacji. Agent nie zatwierdza własnego PR, nie zmienia progów, uprawnień, wzorców wizualnych ani stanu produkcji w ramach testu. Przy MDX, CI i publikacji potrzebny jest niezależny przegląd pełnej zmiany według [standardów 04.5](zakrzewski-ai-standardy-programistyczne.md).

**Przykład AC06-B.** Playwright zapisuje źródło obrazu, wymiary, pozycję kadru i zrzut dla obu motywów osobno na starcie i w biogramie. Sebastian porównuje pary przy identycznej szerokości oraz skali. Zmiana koloru, kontrastu, jasności lub kadru oznacza niezaliczenie. Różnice poza portretem oceniamy osobno. Samo zachowanie tego samego pliku nie wystarcza.

## 2. Kolejność kontroli

| Moment | Zakres | Warunek przejścia |
|---|---|---|
| Lokalnie | Odtwórz błąd lub przygotuj dane dla nowego AC. Uruchom najbliższy test i obejrzyj diff. | Dla regresji zachowaj wynik przed poprawką i po niej. |
| PR z kodem lub treścią | W czystym środowisku wykonaj kolejno `npm ci`, `npm run check`, `npm run build` i `npm run test:release`. W razie zmiany zasobów lub renderowania dodaj `npm run test:perf`. | Wymagane zadania CI kończą się sukcesem. Po błędzie budowy nie używaj poprzednich artefaktów. |
| Chroniony podgląd | Oceniaj zmianę na wersji odpowiadającej PR. Sprawdź zmienione widoki, usługi i wszystkie wymagane części ręczne. | Zapisz wersję podglądu, wyniki i niezależny przegląd tam, gdzie jest wymagany. |
| Kandydat do premiery | Na finalnych materiałach wykonaj T01–T08, pełną kontrolę wydajności i kryteria wydania z NFR. Sprawdź komplet 93 scenariuszy MVP, w tym 3 dla US32. | Najpierw zbierz wyniki 30 historii poprzedzających US32. Następnie zapisz decyzję Sebastiana w US32. Odmowa lub brak decyzji zatrzymuje publikację. |
| Wdrożenie i późniejsza kontrola | Vercel obsługuje zatwierdzoną publikację. Sprawdź US33-P po każdym wdrożeniu. US33-N wykonaj wcześniej w izolacji. US33-B oceń miesięcznie, US27 po pierwszym miesiącu. | Zapisz dostępność, wersję, rozbieżności i podjęte działania. N14 czeka na dane rzeczywiste. |
| Przed integracją AI | US34 i N21 obowiązują przed aktywacją, także gdy nastąpi wcześniej niż premiera. | Potwierdź role, odmowę publikacji, limit i odłączenie na atrapach usług. |

Metoda w CSV wskazuje główny sposób sprawdzenia. Testy graniczne raportu produkcyjnego można wykonać na danych syntetycznych przed startem. Wiersze ręczne przy PR dotyczą zmienionego zakresu. Pełny odbiór obejmuje także ścieżki wspólne. Jeśli zmieni się kandydat, porównaj wersje, wskaż aktualne dowody i powtórz zależne próby. Nie zaliczaj brakującego skryptu ani niedostępnego urządzenia.

## 3. Co sprawdzają narzędzia

- **Vitest i walidacja.** Sprawdzaj niezależnie od interfejsu reguły dat, wartości graniczne czasu lektury, kolejność i unikalność slugów, normalizację ł/l, filtry i rachunek drugiej lektury. Ustal datę odniesienia i kolejność danych. Testy integracyjne łączą parser MDX, Zod, katalog i generatory. Każdy test negatywny ma potwierdzić konkretną przyczynę odmowy.
- **Kompilacja i widoczność.** Porównaj oczekiwane slugi z adresami HTML, RSS, mapą oraz indeksem. Użyj parserów HTML i XML. Otwórz artykuł bez JavaScriptu. Sprawdź canonical, daty, autorstwo, obrazy, przekierowania i rzeczywisty kod 404. Osobną kompilację przeznacz na celowo błędne dane.
- **Playwright.** Uruchamiaj testy na gotowym serwisie. Wybieraj kontrolki według roli i nazwy. Sprawdzaj adres, aktywny element, widoczność i liczbę kart po każdej istotnej akcji. Steruj odpowiedziami w testach T04. Unikaj sztywnych opóźnień. Przy lokalnym filtrowaniu symuluj opóźnienie źródła w teście komponentu bez dodawania sztucznego API do aplikacji.
- **Porównania wizualne.** Zapisz wersje przeglądarki, fontów, skalę i dane. Poczekaj na fonty Playfair Display, Inter i Lora oraz obrazy. Dla tej samej konfiguracji porównaj wzorzec, wynik oraz różnicę. Oceniaj hero, karty, artykuł, spis, menu, filtry, okno Spotlight, puste wyniki, błąd i 404 w obu motywach. Wzorcem kierunku Hybrid Editorial są makiety w `docs/makiety/hybrid-editorial/`. Pierwsze wzorce wymagają akceptacji. Zapisuj powód ich każdej późniejszej zmiany.
- **Bezpieczeństwo publikacji.** Sprawdź minimalne uprawnienia CI, MFA, ochronę gałęzi, izolację podglądu, raporty sekretów i zależności oraz nagłówki. Użyj wyłącznie syntetycznego szkicu z osobną ilustracją. Brak znacznika sprawdź w HTML, danych React, JS, publicznych plikach, RSS, mapie i indeksie. Powtórz po zmianie publicznego wpisu w szkic. W raportach usuń dane prywatne i poświadczenia.
- **Kontrola tokenów.** W pakiecie uruchom w katalogu `assets/tokens` polecenia `node build.mjs --check` oraz `node test.mjs` przy użyciu Node.js 24. Po integracji katalogiem docelowym jest `src/design`. Oddziel wynik kontroli tokenów od oceny strony w przeglądarce.

## 4. Dane i urządzenia

Wykorzystuj odizolowane zestawy danych. Trzy teksty i jeden szkic wystarczą do T05. Zestawy 0, 1, 2, 3, 6, 7 i 8 wpisów obejmują puste listy, parę pod wyróżnieniem i przejście do następnej porcji. Przy filtrach przygotuj siedem dopasowań. Do T06 zachowaj kopię tego samego planu i jego wyników. Do T08 przygotuj dwa rozróżnialne wydania. Nie mieszaj tych zasobów z materiałami premierowymi.

**Automatyczne pomiary układu** obejmują oba motywy oraz 320, 340/341, 374/375, 390, 760/761, 768, 1023/1024, 1200, 1307/1308, 1439/1440, 1919/1920 i 3440 px CSS. Zapis z ukośnikiem oznacza dwie próby. Sprawdź szerokości, liczbę kolumn, brak obcięcia oraz położenie fokusu. Dla PR proponuję Chromium do szybkiej kontroli, a przed wydaniem również Firefox i WebKit.

**Kontrole ręczne** obejmują Safari na iOS lub iPadOS, Chrome na Androidzie oraz Chrome, Firefox i Safari na komputerze. Na rzeczywistym telefonie sprawdź klawiaturę ekranową, obrót, schowek i panel udostępniania. W VoiceOver z Safari i NVDA z Firefoxem wykonaj T01–T04 i T07. Zbadaj także 200% tekstu, zmianę odstępów, kontrast, ograniczony ruch i stany błędów. Dla każdego mającego zastosowanie kryterium WCAG 2.2 A i AA odnotuj wynik lub przeszkodę. Emulacja nie zamyka próby na rzeczywistym urządzeniu.

## 5. Próby przekrojowe przed wydaniem

| Próba | Przebieg i dowód |
|---|---|
| T01 | Start na telefonie → zmiana motywu → obrót → odświeżenie. Zachowaj pary zrzutów i zapis wyboru. |
| T02 | AI i Eksperyment → odświeżenie → plan → powrót → usuń jeden filtr. Porównaj URL, kolejność kart i fokus. |
| T03 | „mowi” → wybór klawiaturą → źródła → kolejna lektura. Powtórz z Escape i zanotuj odczyt zaznaczenia. |
| T04 | Opóźnij lub przerwij odczyt indeksu. Zmień frazę podczas ponowienia. Sprawdź pustą listę, obraz i odmowę schowka. Zachowaj sekwencję stanów. |
| T05 | Zbuduj trzy publikacje i szkic, potem osobny wariant z wadliwymi metadanymi. Zachowaj raport artefaktów i oczekiwany błąd CI. |
| T06 | Zmień plan na wyniki. Porównaj datę pierwotną, adres i liczbę wystąpień w archiwum, serii, Spotlight i RSS. |
| T07 | Artykuł → autor → kontakt → polityka → błędny adres. Potwierdź fokus, kod HTTP i drogę powrotu bez wysyłania wiadomości. |
| T08 | Poza produkcją cofnij B do A. Porównaj wersję startu, artykułu i indeksu. Zapisz czas i oddzielny protokół odtworzenia z kopii. |

## 6. Pomiary i reakcja na błędy

**Wydajność.** Cztery trasy z N09 × dwa profile × trzy zimne wejścia dają 24 próby. Zachowaj surowe pomiary, mediany LCP i CLS, transfer, profile procesora i sieci. Przed otwarciem Spotlight wymagane jest 0 KiB indeksu. Powtórz przekroczenia N11 w tych samych warunkach i wskaż zasób. Do czasu zatwierdzenia budżetów służą kalibracji. Potem powtarzalne przekroczenie blokuje wydanie. Dla 3, 50 i 500 wpisów porównaj liczbę slugów, rozmiar, czas budowy i czas wyszukiwania.

**Pomiar rzeczywisty.** Przed startem potwierdź N13, sposób pomiaru, minimalną liczebność, retencję i brak surowych fraz. Po starcie porównaj p75 dla każdej grupy urządzeń z celami LCP ≤ 2,5 s, INP ≤ 200 ms i CLS ≤ 0,1. Podaj okres i liczebność. Za mała próbka oznacza brak danych. Weryfikuj maksymalnie jedno potwierdzone otwarcie kolejnego wpisu na mierzalną odsłonę z rekomendacjami.

**Działanie serwisu.** Co minutę sprawdzaj odpowiedź i fragment treści na starcie oraz stałym wpisie. Po dwóch kolejnych błędach oczekuj alarmu, a po naprawie potwierdzenia. Uwzględnij pierwszy błąd w dostępności. Podaj osobno pokrycie pomiarów i porównaj dostępność z celem 99,5%. Próbę odzyskania z niezależnej kopii wykonaj w izolacji. Zweryfikuj sumy plików, obraz we wpisie, utratę najwyżej 24 godzin zmian oraz odtworzenie w ciągu 4 godzin od potwierdzenia awarii.

**Błąd lub brak dowodu.** W [rejestrze AC](zakrzewski-ai-odbior-historii.csv) zachowaj wynik rzeczywisty, środowisko, wersję, osobę, datę i odnośnik. W [rejestrze NFR](zakrzewski-ai-odbior-nfr.csv) odwołaj się do tego samego materiału. Statusy pochodzą z 04.8. Awaria infrastruktury powoduje blokadę próby. Niezgodność z oczekiwaniem oznacza niezaliczenie. Zapisz pierwszą porażkę także po udanej powtórce. Ustal przyczynę niestabilności, dodaj test regresji i po poprawce powtórz scenariusz oraz zależne ścieżki w nowym wierszu. Przy ujawnieniu szkicu, niespójnej wersji lub braku dostępu do lektury zatrzymaj akceptację i przekaż właścicielowi decyzję o cofnięciu wydania.

## 7. Otwarte decyzje

Przy inicjalizacji potwierdź wersje narzędzi, dostępne środowiska CI i ochronę gałęzi. Przed uruchomieniem pomiarów wybierz dostawców, minimalną próbkę, retencję i odbiorcę alarmów. Po pierwszej kompilacji zatwierdź budżety. Progi i klasy odbioru rozstrzyga dokument [04.3](zakrzewski-ai-nfr.md).
