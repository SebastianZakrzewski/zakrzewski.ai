# zakrzewski.ai · Wymagania produktowe

**04.1 · PRD v0.1 · Opracowano 19 grudnia 2026 · Zatwierdzono 20 grudnia 2026 przez Sebastiana Zakrzewskiego**

Podstawą są decyzje z brandbooka v0.63 i audyt Design Systemu. Dokument opisuje pierwsze publiczne wydanie polskiej wersji serwisu. Kryteria poniżej służą do przyszłego odbioru. Ich zapis nie oznacza, że testy już wykonano.

## 1. Decyzja produktowa

**Obietnica dla czytelnika.** „Zrozumieć AI. Zrozumieć przyszłość.” Po przeczytaniu publikacji czytelnik potrafi wyjaśnić mechanizm na przykładzie, sprawdzić wniosek albo ocenić zasadność wdrożenia.

**Problem.** Gdy asystent proponuje wolny termin, trudno ocenić, czy rzeczywiście sprawdził kalendarz. Czytelnik potrzebuje przykładu, sposobu weryfikacji i jasnego opisu granic wniosku. Serwis łączy przystępne wyjaśnienia z autorskimi próbami, których przebieg można odtworzyć.

**Cel pierwszego wydania.** Czytelnik trafiający bezpośrednio na tekst może go przeczytać bez konta, poznać autora, zweryfikować podstawy twierdzeń i wybrać kolejną lekturę. Autor samodzielnie publikuje i poprawia materiały w jednym repozytorium.

Najwyższy priorytet ma wiarygodność autora, następnie powracający czytelnicy. SellGenius i Settia AI pojawiają się w biogramie oraz w odpowiednio opisanych przykładach. Rozwój płatnych produktów pozostaje celem dalszych etapów.

## 2. Odbiorcy i ich zadania

| Odbiorca | Zadanie | Oczekiwany rezultat |
|---|---|---|
| Osoba ciekawa AI | Zrozumieć pojęcie bez specjalistycznego przygotowania | Potrafi własnymi słowami wyjaśnić przykład i jego ograniczenie |
| Przedsiębiorca lub menedżer | Ocenić koszt lub ryzyko wdrożenia | Rozpoznaje założenia rachunku i wie, co zmierzyć we własnej firmie |
| Osoba rozwijająca kompetencje | Przenieść wiedzę do pracy | Znajduje instrukcję lub próbę, którą może samodzielnie wykonać |
| Specjalista | Zweryfikować metodę i wynik | Potrafi odtworzyć warunki próby i znaleźć źródła |
| Sebastian jako wydawca | Opublikować materiał raz i aktualizować go bez duplikatów | Jedna zmiana zasila wszystkie listy, wyszukiwarkę i kanał RSS |

## 3. Granice pierwszego wydania

**W MVP** znajdują się strona główna, archiwum z filtrami, artykuł, Laboratorium z planem i wynikami eksperymentu, biogram z kontaktem, wyszukiwarka lokalna Spotlight, stopka, prywatność, 404, RSS oraz proces publikacji. Wszystkie widoki obsługują oba motywy i urządzenia mobilne.

**Po MVP** pozostają odpowiedzi AI, wyszukiwanie semantyczne, agenci redakcyjni i raportowi, interaktywne narzędzia Laboratorium, newsletter, samodzielne strony projektów i osobna infrastruktura AI. Konta czytelników, zapisywanie tekstów, komentarze i panel CMS wymagają osobnej decyzji. Obecność ikony na makiecie nie rozszerza zakresu wydania.

### Materiał startowy

| Publikacja robocza | Przed wydaniem |
|---|---|
| Czy maszyna wie, co mówi? | Zweryfikować dwa warianty żartu, odpowiedzi modelu i źródła. |
| Kiedy chatbot staje się agentem? | Opisać dostęp do fikcyjnego kalendarza i kryterium sprawdzenia wywołań. Bez wykonanej próby publikować wyłącznie jako plan. |
| Ile kosztuje jedna odpowiedź AI? | Pokazać przykład rachunku, datę, jednostki i koszt obsługi całej sprawy. |

Warunkiem startu są trzy zatwierdzone materiały, w tym przynajmniej jeden w Laboratorium. Tytuły są robocze. Czwarty temat „Co dzieje się po kliknięciu «Wyślij»?” może służyć jako szkic do testów wykluczenia.

## 4. Wymagania i kryteria odbioru MVP

Każdy identyfikator oznacza wymaganie pierwszego wydania. Szczegóły estetyczne i zachowania komponentów określają sekcje 02.4–02.17 brandbooka.

| ID | Obszar | Kryterium odbioru |
|---|---|---|
| F01 | Nawigacja | Znak prowadzi do strony głównej. Kolejność linków to Artykuły, Laboratorium, O mnie. Na telefonie menu przesuwa treść, Esc je zamyka, a fokus wraca do przycisku. |
| F02 | Strona główna | Na pierwszej wizycie tło jest jasne. Widać imię i nazwisko, hasło, portret oraz „Czytaj artykuły” i „O mnie”. Przy trzech wpisach występuje jedna duża i dwie mniejsze karty. Żaden wpis się nie powtarza. |
| F03 | Archiwum | Bez filtrów pierwsza publikacja jest wyróżniona, a dwie pozostałe zajmują równe kolumny na komputerze. „Pokaż więcej” pojawia się tylko dla dalszych pozycji. Doładowanie nie powiela kart. |
| F04 | Filtry | Kategoria i format działają łącznie. Filtrowana lista nie wyróżnia pierwszego tekstu. Usunięcie jednego filtra zachowuje drugi. Odświeżenie, udostępnienie adresu i powrót z lektury odtwarzają wybór. |
| F05 | Artykuł | Bez JavaScriptu można przeczytać tytuł, lead, treść, podpis, datę i linki. Widok zawiera czas lektury, ilustrację i udostępnianie. Źródła pojawiają się, gdy istnieją. Przy trzech tekstach „Czytaj także” prowadzi do dwóch innych wpisów. |
| F06 | Długa lektura | Rozwijany spis treści prowadzi do widocznego nagłówka i przenosi tam fokus. Na telefonie polecane teksty układają się pionowo. |
| F07 | Laboratorium | Lista pokazuje publikacje serii niezależnie od kategorii. Przy jednym eksperymencie widać pytanie, status i link do wpisu. Sekcja dalszych materiałów pozostaje ukryta. |
| F08 | Plan i wyniki | Plan przedstawia pytanie, warunki i kryterium sukcesu. Wyniki zawierają przebieg, obserwacje, ograniczenia i wnioski. Aktualizacja zachowuje URL i datę pierwszej publikacji. |
| F09 | Spotlight | Lupa oraz Ctrl+K lub ⌘K otwierają pole. Pusta fraza pokazuje propozycje. Strzałki zmieniają wybór, Enter otwiera wpis, Esc przywraca fokus i pozycję strony. Na telefonie klawiatura pozostawia dostęp do pola i zamknięcia. |
| F10 | Trafność | Lokalny indeks jest pobierany przy pierwszym otwarciu. Dopasowanie tytułu ma pierwszeństwo przed tagami i treścią. Wielkość liter i polskie znaki, także ł/l, nie zmieniają wyników. Jeden slug daje jeden wynik. |
| F11 | O mnie i kontakt | Podpis autora prowadzi do biogramu. „Napisz do mnie” prowadzi do działającego kontaktu. Widać powiązania z SellGenius i Settia AI. Brakujące profile i niegotowe sekcje są pominięte. |
| F12 | Stopka i strony systemowe | Działają linki nawigacyjne, RSS, prywatność i powrót na górę. Nieznany adres i adres szkicu zwracają HTTP 404 z drogą do strony głównej oraz archiwum. |
| F13 | Motyw | Przełączenie zapamiętuje wybór przy kolejnej wizycie, zachowuje filtry i miejsce lektury. Przy tej samej szerokości portret hero i „O mnie” zachowują plik, kolor, jasność, kontrast i kadr. |
| F14 | Publikacja | Jedna zmiana w MDX po zatwierdzeniu przez autora aktualizuje pełny HTML, listy, indeks, mapę witryny i RSS. Błąd walidacji wskazuje plik, zatrzymuje wydanie i pozostawia poprzednią wersję dostępną. |

### Stany wyjątkowe

| ID | Sytuacja | Oczekiwane zachowanie |
|---|---|---|
| E01 | Ładowanie i odświeżanie | Przy oczekiwaniu na pierwsze dane widać statyczny szkielet. Przy odświeżaniu pozostają poprzednie wyniki. Starsza odpowiedź nie nadpisuje nowszej. |
| E02 | Brak trafień | Spotlight zachowuje frazę i daje wybór wyczyszczenia lub archiwum. Pusta lista po filtracji pozwala wyczyścić filtry. Sekcja bez publikacji prowadzi do dostępnych tekstów. |
| E03 | Błąd pobierania | Czytelnik może ponowić próbę z tymi samymi ustawieniami lub przejść do archiwum. Po sukcesie wracają wyniki i komunikat o ich liczbie. |
| E04 | Brak ilustracji lub błąd kopiowania | Zachować miejsce ilustracji i dostępny tytuł. Przy nieudanym kopiowaniu czytelnik otrzymuje adres do ręcznego skopiowania. |

## 5. Treść, adresy i odpowiedzialność

Autor prowadzi prywatne repozytorium zakrzewski-ai w Git i edytuje pliki w Cursorze. Wpis znajduje się w `content/posts/<slug>/index.mdx`. Przy pierwszej publikacji wymagane są tytuł, lead, autor, kategoria, format, data, okładka i pole alt. Źródła i tagi są listami. Seria jest opcjonalna. Slug pochodzi z katalogu, a czas lektury z treści.

- Kategorie to AI, technologia i biznes. Filtr Technologia pojawia się z pierwszym opublikowanym tekstem tej kategorii.
- Formaty obejmują artykuł popularnonaukowy, eksperyment, analizę lub aktualność, poradnik lub studium przypadku oraz felieton lub esej.
- Brak statusu oznacza szkic. Wydanie wymaga `published`. Dla eksperymentu wymagane są seria `laboratory`, pytanie i etap `plan` lub `results`. Seria może zawierać także analizy.
- Każde twierdzenie o wyniku próby musi mieć podstawę w wykonanym teście. Autor rozdziela obserwacje, hipotezy i opinie.

| Cel | Adres |
|---|---|
| Start, archiwum, Laboratorium | `/`, `/artykuly`, `/laboratorium` |
| Wspólny adres artykułu i eksperymentu | `/artykuly/[slug]` |
| Przykład filtrów | `/artykuly?kategoria=ai&format=experiment` |
| Biogram i kontakt | `/o-mnie`, `/o-mnie#kontakt` |
| Prywatność i RSS | `/polityka-prywatnosci`, `/rss.xml` |

Zmiana filtrów zastępuje bieżący wpis historii. Otwarcie lektury dodaje kolejny. Nieznany parametr filtra pomijamy, zachowując poprawny wybór. Zmiana tytułu nie zmienia slugu. Wyjątkowa zmiana adresu wymaga trwałego przekierowania.

## 6. Jakość i ograniczenia wdrożeniowe

| ID | Obszar | Warunek weryfikacji |
|---|---|---|
| Q01 | Dostępność | Sprawdzić wszystkie mające zastosowanie kryteria WCAG 2.2 A i AA w obu motywach. Objąć klawiaturę, czytnik ekranu, widoczny fokus, tekst powiększony do 200%, 320 px CSS i ograniczenie ruchu. Zapisać wyniki prób z 02.17.10. |
| Q02 | Responsywność | Do 760 px jedna kolumna, powyżej 760 do poniżej 1024 px dwie, od 1024 px trzy w archiwum. Laboratorium ma najwyżej dwie. Kontener do 1216 px, tekst do 720 px. Zweryfikować 320, 390, 760/761, 1023/1024, 1200, 1440 i 3440 px oraz obrót telefonu. |
| Q03 | Wygląd | Użyć zatwierdzonych tokenów Hybrid Editorial oraz krojów Playfair Display, Inter i Lora. Sprawdzić pełne hasło hero w obu motywach i brak uciętych tytułów przy 1024 px. Rozmiary typografii wymagają próby w przeglądarce. |
| Q04 | Wydajność | Przed wydaniem porównać transfer i mediany LCP oraz CLS z trzech prób dla startu, archiwum, artykułu i Laboratorium. Budżety z 03.9 są robocze do kalibracji. Przed otwarciem Spotlight transfer indeksu wynosi 0 KiB. |
| Q05 | Rzeczywiste wizyty | Po zebraniu danych sprawdzić 75. percentyl osobno dla telefonu i komputera. Cele to LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Raportować liczbę próbek i oznaczać niedostateczne dane. |
| Q06 | Widoczność | Zweryfikować tytuły, opisy, stałe adresy kanoniczne, widoczne autorstwo i daty zgodne z danymi strukturalnymi, obrazy udostępniania, RSS, favicon oraz mapę witryny. Tylko zatwierdzone wydanie publiczne może być indeksowane. |
| Q07 | Ochrona treści | Sprawdzić brak szkiców i ich zasobów w publicznej kompilacji, ochronę gałęzi, MFA, kontrolę importów MDX, zależności, sekretów i nagłówków. Podglądy nie korzystają z poświadczeń produkcyjnych. |
| Q08 | Utrzymanie | GitHub Actions sprawdza zmianę, autor zatwierdza podgląd, Vercel Pro wdraża produkcję. Potwierdzić monitoring dostępności i błędów, próbę cofnięcia wydania oraz osobną próbę odtworzenia treści i ilustracji z kopii. |

### Powiązanie z architekturą

| Decyzje brandbooka | Skutek dla wydania |
|---|---|
| 03.1, 03.2, 03.3 | Next.js App Router, TypeScript strict, CSS Modules i jeden modularny monolit z kodem pogrupowanym według funkcji. |
| 03.4, 03.5, 03.6 | F03–F08 i F14 korzystają ze wspólnego modelu MDX z walidacją Zod. Autor decyduje o wydaniu. |
| 03.7, 03.8 | F09–F10 i Q06 obejmują wyszukiwanie lokalne, SEO, odpowiedzi na pytania, źródła i rozpoznawalność autora. |
| 03.9, 03.10 | Q04–Q05 i sekcja 7 rozdzielają pomiary wydajności i zachowań czytelników. |
| 03.11, 03.12, 03.13 | Q07–Q08 obejmują zabezpieczenia i hosting. Osobną usługę AI można wydzielić później, gdy uzasadnią to pomiary lub izolacja uprawnień. |

## 7. Jak ocenimy wartość produktu

**Główny wskaźnik** to odsetek odsłon publikacji, po których czytelnik otworzył inny tekst przez „Czytaj także”. Licznik obejmuje maksymalnie jedno takie przejście na odsłonę. Mianownikiem są mierzalne odsłony z dostępnymi rekomendacjami. Samo kliknięcie nie dowodzi przeczytania drugiego tekstu.

| Pytanie | Dane do zebrania | Decyzja po przeglądzie |
|---|---|---|
| Które tematy przyciągają czytelników? | Wejścia według źródła, strony docelowej i kategorii. Osobno kliknięcia i wyświetlenia zapytań o autora w Search Console. | Wybrać temat następnego materiału. |
| Czy odbiorcy angażują się w lekturę? | Aktywny czas i przewijanie według formatu. Powroty tylko przy wiarygodnej metodzie pomiaru. | Sprawdzić wstęp i strukturę słabiej działającego tekstu. |
| Czy czytelnik poznaje autora? | Przejścia do biogramu, kliknięcia profili i kontaktu. Potwierdzone zapytania osobno. | Poprawić ścieżkę od tekstu do kontaktu. |
| Czy Spotlight znajduje treść? | Udział prób zakończonych wyborem wpisu i udział prób bez trafień. | Skorygować słownictwo lub kolejność wyników. |

Na start rejestrujemy identyfikatory wpisów i zagregowane zdarzenia. W Spotlight pomijamy surowe frazy i pojedyncze naciśnięcia klawiszy. Przed włączeniem analityki ustalić narzędzie, sposób pomiaru, okres przechowywania i odpowiadający im opis prywatności.

Pierwszy miesiąc służy wyznaczeniu poziomu odniesienia. Sebastian sprawdzi jakość danych, wybierze jeden temat i jedną ścieżkę do poprawy. Cele wzrostu pozostają do ustalenia po pomiarze. Raporty AI wymagają dwóch porównywalnych okresów i wystarczających danych.

## 8. Próby odbiorowe całych ścieżek

| Próba | Czynności | Wynik do potwierdzenia |
|---|---|---|
| T01 · Pierwsza wizyta | Otwórz start na telefonie, zmień motyw, obróć urządzenie i wróć po odświeżeniu. | F01, F02, F13. Ten sam portret przy tej samej szerokości. Motyw pozostaje wybrany. |
| T02 · Powrót do listy | Ustaw AI i Eksperyment, odśwież adres, otwórz plan i wróć. Usuń jeden filtr. | F03, F04, F07. Przywrócone filtry i właściwa lista bez duplikatów. |
| T03 · Klawiatura | Wyszukaj „mowi”, otwórz wynik, przejdź do źródeł i kolejnego tekstu. Powtórz z Esc. | F05, F06, F09, F10. Czytelny fokus, prawidłowy wynik i powrót do wywołującego elementu. |
| T04 · Awaria | Zablokuj pobieranie indeksu w środowisku testowym. Ponów próbę i zmień frazę w trakcie. Następnie sprawdź pustą listę i błąd kopiowania. | E01–E04. Działa dostęp do lektury. Ostatnie zapytanie decyduje o wynikach. |
| T05 · Publikacja | Zbuduj trzy wpisy publiczne i unikalny szkic z ilustracją. W oddzielnej próbie wprowadź błędne metadane. | F14, Q07. Trzy adresy publikacji. Szkic i jego grafika są nieobecne w publicznych plikach. Niepoprawne wydanie zatrzymane. |
| T06 · Wyniki próby | Zaktualizuj plan do wyników na danych testowych i sprawdź archiwum, Laboratorium, Spotlight i RSS. | F08. Wszystkie linki prowadzą do tego samego adresu. W każdym zestawieniu występuje jedna wersja wpisu. |
| T07 · Zaufanie i kontakt | Z artykułu przejdź do autora, kontaktu, polityki prywatności i błędnego adresu. | F11, F12. Działające linki, poprawny status HTTP i droga powrotu. |
| T08 · Cofnięcie wydania | Na środowisku testowym przywróć poprzednią wersję. Sprawdź start, artykuł i indeks. | Q08. Serwis i wyniki wyszukiwania odpowiadają tej samej wersji treści. |

## 9. Warunki publicznego wydania

**Właściciel decyzji o uruchomieniu** — Sebastian Zakrzewski. W protokole odbioru zapisać wersję wdrożenia, urządzenie, wynik, dowód oraz datę ponownego testu po poprawce.

- [ ] Autor zatwierdził trzy publikacje, biogram, publiczny kontakt i prawa do materiałów. Portret autora to `public/images/sebastian-portrait.webp` 1200 × 1500 px, wyświetlany w kadrze 1∶1 i identyczny w obu motywach. Okładki mają min. 1600 × 1200 px z dobrym kadrem mobilnym.
- [ ] Próby T01–T08 przeszły pomyślnie. Zweryfikowano wymagania F01–F14, stany E01–E04 oraz warunki przedwdrożeniowe Q01–Q08. Pomiary rzeczywistych wizyt mają skonfigurowaną zbiórkę i termin przeglądu.
- [ ] Sprawdzono publiczny HTML, poprawność indeksowania, brak prywatnych danych i zgodność tekstu polityki prywatności z faktyczną konfiguracją.
- [ ] Zweryfikowano domenę, DNS, HTTPS, przekierowania, alerty, kopie i możliwość odtworzenia. Po włączeniu ruchu sprawdzono produkcyjne adresy z telefonu poza kontem autora.

**Otwarte przed wdrożeniem.** Ustalić właściciela repozytorium i plan GitHub, wersje zależności, dostawców monitoringu i analityki, budżety po pierwszej kompilacji, porcję „Pokaż więcej” i rozmiar hasła hero. Wyniki rzeczywistych wizyt można ocenić dopiero po uruchomieniu. Termin wydania i koszt usług wymagają oddzielnej decyzji.

## 10. Utrzymanie dokumentacji

PRD określa zakres produktu i wyniki odbioru. Brandbook opisuje decyzje projektowe. Specyfikacje 04.2 i 04.3 rozwiną zachowania oraz warunki jakości, zachowując identyfikatory wymagań. Przy planowaniu prac w Linear odwołujemy się do identyfikatorów i dokumentów źródłowych. Zadania powstaną po akceptacji epików i historii użytkowników.
