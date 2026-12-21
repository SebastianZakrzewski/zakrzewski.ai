# zakrzewski.ai · Dokumentacja techniczna MVP

**04.4 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**  
Właściciel produktu i wydania — Sebastian Zakrzewski. Odbiorcy — programiści, agenci implementacyjni i testerzy. Dokument opisuje system do zbudowania. Repozytorium aplikacji, konfiguracja dostawców i wyniki testów produkcyjnych powstaną w kolejnych etapach.

## 1. Co budujemy

Polski serwis publikacyjny z jedną aplikacją Next.js App Router, React, TypeScript strict i lokalnym MDX. Pierwsze wydanie obsługuje trzy publiczne teksty, w tym plan eksperymentu, oraz dowolne szkice autora. Czytelnik otrzymuje artykuł w HTML, a wyszukiwarka pobiera indeks przy pierwszym użyciu. Jeden autor publikuje przez Git po sprawdzeniu podglądu.

| Pytanie | Dokument rozstrzygający |
|---|---|
| Co obejmuje MVP i kiedy można je wydać? | [PRD 04.1](zakrzewski-ai-prd.md) |
| Jak ma się zachować widok po akcji czytelnika? | [Specyfikacja 04.2](zakrzewski-ai-specyfikacja-funkcjonalna.md) |
| Jaki jest próg i jak zebrać dowód? | [NFR 04.3](zakrzewski-ai-nfr.md) i [rejestr](zakrzewski-ai-odbior-nfr.csv) |
| Jakie są reguły marki i przyjęte decyzje techniczne? | [Brandbook](zakrzewski-ai-brandbook.md), rozdziały 02 i 03 |

W nowej sesji agenta wystarczy zacząć od identyfikatora wymagania z sekcji 10 i przeczytać odpowiadające mu rozdziały. Jeśli opis realizacji koliduje z zatwierdzonym wymaganiem, zachować wymaganie i zgłosić rozbieżność. Nowe nazwy funkcji, plików generowanych i poleceń w tym dokumencie są propozycją implementacyjną.

## 2. Granice aplikacji

| Ścieżka w planowanym repozytorium | Zadanie i dozwolone zależności |
|---|---|
| `content/posts/<slug>/` | Jeden plik index.mdx i źródłowe ilustracje. Trzymać poza publicznym katalogiem. |
| `src/features/content/` | Jedyny odczyt katalogów wpisów. Rozdzielić walidację, budowanie katalogu, funkcje serwerowe oraz typy bez kodu serwerowego. |
| `src/features/articles/` | Karty, archiwum, lektura, spis treści i udostępnianie. Pobiera dane przez interfejs katalogu. |
| `src/features/laboratory/` | Lista serii i prezentacja etapu eksperymentu. Używa wspólnych kart i adresów. |
| `src/features/search/` | Generator indeksu po stronie budowania, osobno interfejs Spotlight i funkcje wyszukiwania w przeglądarce. |
| `src/components/` | Nagłówek, stopka, kontrolki. Przyjmują dane i akcje. Bez bezpośredniego odczytu MDX. |
| `src/design/` | Źródło tokens.json, generator, wynikowe CSS i TS. CSS Modules przy komponencie. |
| `src/app/` | Kompozycja widoków, routing, metadane, błędy i odpowiedzi RSS. |
| `src/mdx-components.tsx` | Jedno mapowanie nagłówków, linków, ilustracji, cytatów i komponentów redakcyjnych. |
| `public/` | Wyłącznie zasoby publiczne. Wytwarzane obrazy i indeks pochodzą z bieżącego katalogu opublikowanych wpisów. |
| `tests/`, `docs/` | Dane syntetyczne, testy, dowody odbioru i decyzje. Nie umieszczać przykładowych wpisów testowych w produkcyjnej kolekcji. |

Komponenty serwerowe składają dokument, a klient obsługuje małe obszary interaktywne. Oznaczyć moduły dostępu do plików jako serwerowe. Typy importować przez `import type`. Nie eksportować czytnika plików ze wspólnego modułu ładowanego przez klienta. Do klienta przekazywać wyłącznie pola potrzebne do danej interakcji. MVP działa bez bazy, CMS, kont użytkowników i usługi generującej odpowiedzi.

## 3. Kontrakt wpisu i proces budowania

Przykład metadanych w `content/posts/kiedy-chatbot-staje-sie-agentem/index.mdx`. Dane testowe ilustrują publiczny plan. Data, autor i plik grafiki wymagają potwierdzenia przy tworzeniu materiału.

```mdx
export const post = {
  status: "published",
  title: "Kiedy chatbot staje się agentem?",
  lead: "Sprawdzam, czy asystent naprawdę odczytał kalendarz.",
  author: "sebastian-zakrzewski",
  category: "ai",
  format: "experiment",
  series: "laboratory",
  tags: ["agenci AI", "kalendarz"],
  publishedAt: "2026-12-20",
  cover: { file: "okladka.webp", alt: "Klucz w zamku jednej z dwóch szuflad." },
  sources: [],
  experiment: { stage: "plan", question: "Czy asystent sprawdzi dostępność terminu?" }
}

## Jak to sprawdzę?

Porównam odpowiedzi na to samo pytanie z dostępem do fikcyjnego kalendarza i bez niego.

## Co uznam za sukces?

Sprawdzę zapis wywołania narzędzia i zgodność odpowiedzi z kalendarzem.
```

**Reguły Zod i kontroli plików**

- Nazwa folderu jest unikalnym slugiem. Proponowany wzorzec to `^[a-z0-9]+(?:-[a-z0-9]+)*$`. Zmiana tytułu nie zmienia adresu. W wyjątkowym przypadku przeniesienia zapisać mapę stary → nowy i sprawdzić brak pętli.
- Brak statusu daje `draft`. Szkic potrzebuje tytułu. Inny status niż `draft` lub `published` zatrzymuje budowanie. Dla publikacji wymagane są niepuste title, lead, poprawny identyfikator autora, category, format, publishedAt, cover.file i pole cover.alt. Daty kalendarzowe YYYY-MM-DD. Opcjonalne updatedAt nie może poprzedzać publishedAt. Do czasu wprowadzenia planowania przyszłą datę publikacji zgłosić autorowi i zatrzymać wydanie.
- Category przyjmuje ai, technology albo business. Format przyjmuje explainer, experiment, analysis, guide lub essay. Tags to unikalne ciągi, sources to lista par title i url. Domyślne listy są puste. Seria laboratory jest opcjonalna. Experiment wymaga tej serii oraz pytania i stage równego plan lub results. Pozostałe formaty pomijają obiekt experiment. Analiza może należeć do serii.
- Zasób musi istnieć wewnątrz katalogu danego wpisu. Sprawdzić położenie po rozwiązaniu ścieżki i linków symbolicznych. W opisach alternatywnych stosować 02.17.8. Tekst lektury wyprowadzić z drzewa treści. Czas lektury to liczba słów podzielona przez 200, zaokrąglona w górę, minimum minuta. Wspólna funkcja obsługuje karty, artykuł i indeks.

### Kolejność budowania

1. Rozpoczynać z czystym katalogiem wygenerowanych plików. Odczytać deklarację `post` parserem składni MDX i JS jako literał danych. Odrzucić wywołania funkcji, wyliczane pola i odwołania do zmiennych w metadanych. Nie uruchamiać całego wpisu w celu ustalenia jego statusu.
2. Zweryfikować status i metadane. Oddzielić szkice przed utworzeniem importów i kopiowaniem plików. Dla szkicu używać wyłącznie autoryzowanego podglądu autora poza publiczną kompilacją. Nie udostępniać trybu szkiców przez parametr URL.
3. Dla publicznych wpisów dopuścić sprawdzone komponenty MDX. Kontrolować importy przed kompilacją. Zbudować jawny serwerowy rejestr importów publicznych plików. Unikać szerokiego dynamicznego importu całego katalogu. Przetworzyć wyłącznie ilustracje użyte przez publiczne wpisy.
4. Utworzyć katalog publiczny sortowany malejąco po dacie pierwszej publikacji, przy remisie rosnąco po slugu. Z niego wyprowadzić trasy, listy, metadane, RSS, mapę witryny i indeks. W każdym miejscu użyć jednej funkcji `postHref(slug)`.
5. Po kompilacji sprawdzić publiczne HTML, dane komponentów, zasoby klienta, mapę strony, indeks i RSS z użyciem syntetycznego szkicu. Błąd ma podać etap, ścieżkę i pole, bez ujawniania prywatnej treści.

### Interfejsy między modułami

| Funkcja | Wynik i ograniczenia |
|---|---|
| `listPublicPosts()` | Posortowane publiczne metadane, wyłącznie na serwerze. |
| `getPublicPost(slug)` | Metadane, komponent MDX i spis treści albo brak wyniku. Nie odczytuje pliku według dowolnego parametru żądania. |
| `toCard(post)` | Slug, tytuł, lead, kategoria, format, seria, etap, czas i publiczna ilustracja. Bez treści MDX. |
| `relatedPosts(slug, limit)` | Wyklucza bieżący materiał i duplikaty. Proponowana kolejność to wspólne tagi, kategoria, potem najnowsze wpisy. Limit 2. |
| `buildSearchIndex(posts)` | Wersja danych i rekordy z tekstem publicznym. Oddzielny plik, poza danymi startowymi strony. |

## 4. Trasy i renderowanie

| URL | Plik względem src/app | Zachowanie |
|---|---|---|
| `/` | `page.tsx` | Hero, jeden wyróżniony i dwa mniejsze teksty. Wykluczyć ich slugi z dalszej siatki. |
| `/artykuly` | `artykuly/page.tsx` | Archiwum i klient filtrów. Bez filtrów pierwsza karta wyróżniona, pozostałe bez duplikatów. |
| `/artykuly/[slug]` | `artykuly/[slug]/page.tsx` | Prerenderować slugi publiczne przez generateStaticParams. Ten sam URL dla planu i wyników. |
| `/laboratorium` | `laboratorium/page.tsx` | Wybrać serię laboratory. Wyróżnić najnowszy eksperyment, pozostałe materiały pokazać raz. Sama analiza nie dostaje etykiety eksperymentu. |
| `/o-mnie` | `o-mnie/page.tsx` | Biogram z celem #kontakt i wyłącznie potwierdzonymi kanałami. |
| `/polityka-prywatnosci` | `polityka-prywatnosci/page.tsx` | Treść zgodna z używanymi usługami, spis treści i przeniesienie fokusu. |
| `/rss.xml` | `rss.xml/route.ts` | GET, poprawny XML z kodowaniem UTF-8. Stały identyfikator wpisu przy aktualizacji. |
| `/sitemap.xml`, `/robots.txt` | `sitemap.ts`, `robots.ts` | Adresy publiczne i konfiguracja indeksowania właściwa dla środowiska. |
| Pozostałe | `not-found.tsx` | Oryginalny adres, HTTP 404, linki do startu i archiwum. |

Wspólny layout ustawia język pl, lokalne fonty Playfair Display 700, Inter 400/500/600 i Lora 400/700, tokeny, link pomijania, nawigację, region główny, stopkę i Spotlight. Dla wpisu wyznaczaj metadane oraz zawartość ze wspólnego odczytu. Sprawdź slug przed rozpoczęciem strumieniowania strony i przetestuj rzeczywisty kod HTTP dla szkicu i nieznanego URL. Przy konfiguracji bez Cache Components rozważ `dynamicParams = false`. Przypnij wersje zależności i zweryfikuj zachowanie na kompilacji produkcyjnej.

Generuj bezwzględne adresy publiczne z jednego zatwierdzonego adresu bazowego. Wpis ma własny tytuł, opis, canonical, Open Graph i Article z autorem Person, datami i obrazem. Profil autora zawiera ProfilePage. Serializować JSON-LD bez możliwości zamknięcia znacznika przez tekst wpisu. W mapie pomijać filtry, szkice, błędy i podglądy. Proponujemy canonical archiwum bez filtrów dla jego wariantów. Dostęp do podglądów kontrolować niezależnie od noindex.

## 5. Interakcje w przeglądarce

### Archiwum

Dla MVP przekazujemy klientowi karty bez pełnych tekstów. Początkowa lista pozostaje widoczna w HTML. Odczyt parametrów przez useSearchParams ograniczyć do małego komponentu wewnątrz Suspense. W widoku zastępczym zachować funkcjonalne odnośniki do tekstów. Przetestować bezpośrednie otwarcie przefiltrowanego URL po zbudowaniu serwisu.

- Dekodować `kategoria` i `format` według słowników z sekcji 3. Pominąć nieznany wybór bez utraty drugiego. Kategorię Technologia pokazać po pierwszej publikacji. Po połączeniu filtrów uwzględniać oba warunki i wyłączyć wyróżnienie.
- Zmiana filtra zastępuje wpis historii bez skoku na górę. Wejście w publikację tworzy nowy wpis historii. Zapamiętać w obrębie karty przeglądarki liczbę widocznych kart i slug powrotu dla adresu listy. Po powrocie najpierw odsłonić potrzebną porcję, potem przywrócić pozycję i fokus. Po zmianie filtrów wyzerować porcję.
- Pokaż więcej działa do wyczerpania wyników. Wyświetlamy 6 kart na porcję poza wyróżnieniem. Sprawdzić 0, 1, 2, 3, 6, 7 i 8 wpisów oraz usunięcie ostatniego filtra. Dla pary pod wyróżnieniem stosować wyjątek dwóch kolumn.

### Spotlight

Pierwsze otwarcie pobiera `/search/index.<hash>.json`. Hash obliczyć z deterministycznej zawartości indeksu. Do HTML trafi tylko jego URL. Przechowywać jedno współdzielone żądanie i ostatni poprawny wynik w pamięci. Przy błędzie usunąć odrzuconą obietnicę i umożliwić ponowienie. Przy zmianie wersji strony wykorzystać nowy adres. Jeśli stary adres przestał działać, udostępnić archiwum i możliwość odświeżenia strony.

Rekord zawiera slug, tytuł, tagi, publiczny tekst, etykietę, czas i miniaturę. Wykluczyć importy, kod techniczny MDX, komentarze i prywatne metadane. Nie wysyłać frazy do analityki. Wspólna funkcja dla zapytania i pól indeksu wykonuje małe litery, normalizację NFD, usunięcie znaków łączących, zamianę ł na l oraz uporządkowanie spacji.

1. Pusta fraza pokazuje proponowane lektury. Dla pozostałych porównać frazę kolejno z tytułem, tagami i treścią. Zachować najwyższą pozycję dla każdego slugu. Remisy rozstrzyga kolejność katalogu.
2. Przy odpowiedzi na ładowanie przeliczyć wyniki dla najnowszej frazy. Zamknięcie dialogu anuluje aktualizowanie widoku. Błąd pobrania ma własny stan, oddzielny od pustej listy.
3. Po otwarciu z lupy, Ctrl+K lub ⌘K przenieść fokus do pola. Ogłaszać liczbę i aktywny wynik. Strzałki zmieniają zaznaczenie, Enter otwiera aktywny wpis, Esc zamyka okno. Po anulowaniu przywrócić fokus i pozycję strony. Na telefonie przewijać listę pod polem i przyciskiem zamknięcia.

### Motyw, artykuł i obsługa błędów

- Na pierwszej wizycie użyć jasnego tła. Odczytać wybór przed pierwszym malowaniem zgodnie z polityką skryptów. Ustawiać data-theme na html. Przy błędzie pamięci lokalnej utrzymać wybór w widoku. Ten sam portret, źródło i obszar kadru obowiązują w obu motywach.
- Spis treści i nagłówki tworzyć z tego samego drzewa. Powtarzające się nagłówki otrzymują unikalne identyfikatory. Po wybraniu sekcji zwinąć spis, ustawić fragment adresu i fokus. Zarezerwować miejsce pod stałym nagłówkiem. Zachować treść i odnośniki po wyłączeniu JavaScriptu.
- Udostępniać kanoniczny URL. Anulowanie przez użytkownika nie wywołuje błędu. Gdy systemowe udostępnianie jest niedostępne, zaoferować kopiowanie. Przy odmowie wyświetlić pole tylko do odczytu z adresem do zaznaczenia.
- Statyczne szkielety zachowują geometrię kart. Region wyników oznaczyć jako zajęty podczas pobierania. Komunikaty umieścić poza nim. Awaria ilustracji pozostawia jej obszar i widoczny tytuł. Błąd jednej funkcji nie może ukrywać treści artykułu.

## 6. Projekt wizualny i integracja zasobów

Rozpakować pakiet tokenów do src/design i zachować jedno źródło tokens.json. W katalogu tokenów użyć Node.js 24 do wykonania `node build.mjs --check` oraz `node test.mjs`. Po zmianie źródła najpierw uruchomić `node build.mjs`. Włączyć wygenerowany tokens.css globalnie. Nie dokładać ponownie kopii palety i siatki ze starszych demonstracji.

Przenieść jeden wariant ikon, np. sprite SVG. Ikona dekoracyjna jest ukryta przed czytnikiem. Przycisk ikony ma nazwę działania i obszar minimum 44 × 44 px. Zapewnić lokalne fonty Playfair Display 700, Inter 400/500/600 (`@fontsource/inter`) oraz Lora 400 i 700 z prawem użycia. Portret autora to `public/images/sebastian-portrait.webp` 1200 × 1500 px.

Układ sprawdzać według 04.3. Zachować kontener 90% do 1216 px (`76rem`), kolumnę lektury 720 px, skalę 4 px i progi 760/1024 px. Hero powyżej 760 px ma proporcje 55% / 4% / 41%. Przyciski akcji mają promień 9999 px i wysokość 48 px. Zweryfikować naturalne łamanie hasła hero bez wymuszania jednej linii. Dla obrazów podać wymiary, zestawy rozdzielczości i poprawne rozmiary wyświetlania. Element krytyczny LCP wskazać na podstawie pomiaru dla danego widoku. Przy ograniczonym ruchu wyłączyć również efekty uruchamiane przez skrypty, w tym powiększenie okładki karty.

## 7. Konfiguracja i wydawanie

| Środowisko | Dane i uprawnienia | Widoczność |
|---|---|---|
| Local | Treści autora, syntetyczne dane testowe i lokalny podgląd szkiców | Na urządzeniu autora |
| Preview | Publiczny katalog kandydata, osobne dane testowe, bez sekretów produkcyjnych | Kontrolowany dostęp i noindex |
| Production | Wyłącznie zatwierdzone wpisy, konfiguracja docelowa | Domena kanoniczna i indeksowanie po kontroli wydania |

Proponowane ustawienia serwerowe to `SITE_URL` z adresem kanonicznym, `APP_ENV` z wartością local, preview lub production oraz `RELEASE_ID` z identyfikatorem kompilacji. Brak lub błąd konfiguracji produkcyjnej zatrzymuje wydanie. Do przeglądarki można przekazać identyfikator wersji. Przykładowa konfiguracja w repozytorium zawiera wyłącznie nazwy i jawne przykłady. Poświadczenia wdrożeniowe, monitoringu i kopii przechowywać oddzielnie. MVP nie potrzebuje klucza modelu AI.

**Proponowany kontrakt poleceń** do utworzenia podczas inicjalizacji repozytorium. Przykład zakłada npm i zatwierdzony package-lock.json. Poniższe polecenia aplikacji nie zostały jeszcze wdrożone.

| Polecenie | Wynik |
|---|---|
| `npm ci` | Powtarzalna instalacja według pliku blokady |
| `npm run dev` | Lokalny podgląd autora |
| `npm run check` | Lint, kontrola typów, walidacja treści, spójność tokenów i testy jednostkowe |
| `npm run build` | Wygenerowanie publicznego katalogu i indeksu, następnie kompilacja Next.js |
| `npm run test:release` | Testy na gotowej kompilacji, w tym bez JS, wykluczenie szkiców, statusy HTTP i kontrola RSS |
| `npm run test:perf` | Profile mobilne i desktopowe dla czterech tras oraz artefakty do porównania |

**Przebieg zmiany.** GitHub Actions uruchamia testy dla propozycji zmiany z minimalnymi uprawnieniami. Zmiany w MDX, zależnościach i konfiguracji automatyzacji podlegają przeglądowi. Vercel tworzy podgląd. Sebastian ocenia podgląd i scala po zaliczeniu wymaganych kontroli. Produkcję publikuje integracja Vercel. GitHub Actions nie uruchamia drugiego wdrożenia. Sprawdzić ochronę gałęzi i możliwości posiadanego planu przed wdrożeniem.

**Kontrola spójności wydania.** Z kompilacji zachować w CI prywatny wykaz obejmujący identyfikator wydania, publiczne slugi, daty aktualizacji i hash indeksu. Po wdrożeniu pobrać stronę główną, znany artykuł, jego indeks wskazany przez bieżący HTML, RSS i mapę witryny. Porównać URL, tytuł i daty stosownie do formatu. Wykluczyć duplikaty oraz znacznik szkicu. Sprawdzić nieznany URL i HTTPS. Wynik przypisać do wersji. W razie rozbieżności wstrzymać kolejne wydanie i sprawdzić pamięć podręczną oraz artefakty.

## 8. Pomiary i reagowanie na awarie

**Wydajność.** Dla strony głównej, archiwum, artykułu i Laboratorium wykonać po trzy zimne wejścia w dwóch profilach. Zachować 24 wyniki i mediany LCP oraz CLS. Zmierzyć transfer indeksu przed otwarciem Spotlight (0 KiB) i po otwarciu. Budżety N11 skalibrować przed ich egzekwowaniem. Dla katalogów 3, 50 i 500 wpisów porównać czas budowania, rozmiar indeksu i czas do pojawienia się wyników.

**Ruch rzeczywisty.** Grupować pomiary według typu strony, klasy urządzenia i wydania. Raportować p75 oraz liczebność dla LCP ≤ 2,5 s, INP ≤ 200 ms i CLS ≤ 0,1. Brak interakcji nie oznacza zerowego INP. Przy małej próbie oznaczyć brak danych. Dobór narzędzia i dolny próg liczebności pozostają otwarte.

**Analityka.** Proponowane zdarzenia to view_post, related_open, author_open, contact_click i search_outcome. Dla related_open potwierdzić otwarcie innego wpisu, liczyć najwyżej raz na kwalifikującą się odsłonę i porównać z liczbą odsłon zawierających rekomendacje. Dla search_outcome rejestrować wybór lub brak trafień bez frazy i klawiszy. Nie przesyłać adresów z dowolnymi parametrami. Zweryfikować próbkę zdarzeń, retencję i opis prywatności przed włączeniem pomiarów.

**Monitoring.** Co minutę sprawdzać odpowiedź i znacznik treści na stronie głównej i w stałym wpisie. Po dwóch kolejnych błędach powiadomić właściciela. Pierwszą awarię uwzględnić w wyniku. Miesięczny cel to 99,5% poprawnych prób. Raportować osobno pokrycie pomiarów oraz braki danych. Weryfikować także odbiór błędów aplikacji i alerty kosztowe.

| Zdarzenie | Działanie | Warunek zamknięcia |
|---|---|---|
| Błąd przed wydaniem | Zatrzymać scalanie, wskazać plik i etap, poprawić oraz ponowić test. | Ostatnia publiczna wersja działa, poprawiona zmiana przeszła kontrole. |
| Wadliwe wdrożenie | Zapisać wersję i czas, przywrócić ostatnie sprawne wdrożenie Vercel. Zweryfikować zgodność konfiguracji i zmiennych środowiska. Skorygować kod w Git. | Kontrola spójności z §7 zakończona pomyślnie. Monitor potwierdza dostępność. |
| Utrata źródeł | Zatrzymać publikację. Odtworzyć prywatne repozytorium i oryginały ilustracji z niezależnej kopii w odizolowanym środowisku. Porównać sumy kontrolne, odtworzyć konfigurację i zbudować serwis. | Potwierdzić stan danych sprzed maksymalnie 24 h i przywrócenie serwisu do 4 h od potwierdzenia awarii. |
| Awaria pomiarów lub Spotlight | Zachować lekturę i archiwum. Zarejestrować błąd bez treści zapytania. W Spotlight umożliwić ponowienie. | Weryfikacja poprawnej odpowiedzi i braku utraty stanu czytelnika. |

Kopie wykonywać minimum raz na dobę, kontrolować sukces i czas od ostatniej poprawnej kopii. Cofnięcie wydania i odtwarzanie źródeł przetestować osobno. Do protokołu wpisać wersję, czasy, zakres utraconych zmian oraz dowody. Cele operacyjne pochodzą z NFR.

## 9. Instrukcja rozpoczęcia prac

1. Ustalić właściciela repozytorium, wersje środowiska i zależności oraz format blokady. Umieścić dokumentację w docs. Przed pierwszym wdrożeniem wskazać dostawców monitoringu, kopii, analityki oraz odbiorcę alarmów.
2. Zbudować jeden przepływ od MDX do artykułu. Dodać trzy publiczne wpisy testowe i szkic z unikalną ilustracją. Sprawdzić HTML bez JS, brak szkicu, prawdziwe 404 i blokadę niepoprawnego wpisu.
3. Podłączyć listy, Spotlight i RSS do tego samego katalogu. Zmienić plan w wyniki. Sprawdzić stały URL, daty i pojedynczy rekord we wszystkich kanałach.
4. Uzupełnić widoki, zachowania klawiaturowe, błędy i analitykę. Uruchomić próby z §10, wpisać dowody do rejestru NFR i przeprowadzić odbiór autora.
5. Przed przyszłą integracją AI wykonać N21. Wydzielenie usługi wymaga uzasadnienia zgodnie z 03.13. Publiczna lektura i lokalne wyszukiwanie muszą działać po jej odłączeniu.

## 10. Macierz weryfikacji

| Obszar | PRD i próby | NFR do sprawdzenia | Sekcje |
|---|---|---|---|
| Nawigacja, hero, motywy | F01 F02 F13 Q01 Q02 Q03 T01 | N01 N02 N03 N04 N05 N06 N07 N08 | 4–6 |
| Archiwum i seria | F03 F04 F07 T02 | N05 N06 N12 | 3–5 |
| Lektura i Spotlight | F05 F06 F09 F10 Q04 Q05 T03 | N09 N10 N11 N12 N13 N14 | 4–5, 8 |
| Stany wyjątkowe | E01 E02 E03 E04 T04 | N04 N23 | 5, 8 |
| Publikacja i bezpieczeństwo | F14 Q07 T05 | N17 N18 N19 N20 N21 N22 | 3, 7–9 |
| Aktualizacja eksperymentu | F08 T06 | N15 N16 | 3–4, 7 |
| Biogram i strony systemowe | F11 F12 Q06 T07 | N15 N16 N20 | 4, 8 |
| Utrzymanie | Q08 T08 | N24 N25 N26 N27 | 7–8 |

Wyniki należy rejestrować według etapów w NFR. Pokrycie identyfikatorów w tabeli oznacza przypisanie wymagań do implementacji. Nie potwierdza przejścia testów.

## 11. Odnośniki do dokumentacji

- [Next.js — MDX](https://nextjs.org/docs/app/guides/mdx) i [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
- [Next.js — useSearchParams](https://nextjs.org/docs/app/api-reference/functions/use-search-params) i [not-found](https://nextjs.org/docs/app/api-reference/file-conventions/not-found)
- [GitHub Actions — uprawnienia](https://docs.github.com/en/actions/reference/security/secure-use) i [Vercel — cofnięcie wydania](https://vercel.com/docs/instant-rollback)
