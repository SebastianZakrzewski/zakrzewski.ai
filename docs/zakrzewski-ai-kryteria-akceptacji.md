# zakrzewski.ai · Kryteria akceptacji

**04.8 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**

[34 historie](zakrzewski-ai-epiki-i-historie.md) mają po trzy scenariusze. Litery P, N i B oznaczają odpowiednio ścieżkę pozytywną, negatywną i przypadek brzegowy. Numer AC odpowiada numerowi US. W próbie negatywnej oczekiwanym sukcesem może być odmowa operacji. Dane do symulacji błędów są syntetyczne. Próby awarii i odzyskiwania wykonuj poza produkcją.

## Wspólna definicja ukończenia

1. Potwierdź zakres historii i jej zależności z 04.7. Oceniaj wszystkie warunki z [PRD](zakrzewski-ai-prd.md), [specyfikacji](zakrzewski-ai-specyfikacja-funkcjonalna.md) i wskazanych [NFR](zakrzewski-ai-nfr.md). Poniższe przypadki uzupełniają próby przekrojowe T01–T08.
2. Dla każdej historii zalicz P, N i B oraz dołącz wskazany przy niej dowód. W [rejestrze](zakrzewski-ai-odbior-historii.csv) zapisz rzeczywisty wynik, wersję, środowisko lub urządzenie, datę, osobę sprawdzającą oraz link do dowodu. Rekordy NFR utrzymuj w [osobnej tabeli](zakrzewski-ai-odbior-nfr.csv). Używaj wspólnych odnośników do tych samych dowodów.
3. Dopuszczalne statusy to „Niewykonany”, „Zaliczony”, „Niezaliczony” i „Zablokowany”. Zapisz przyczynę blokady lub powiązany błąd. Po poprawce zachowaj poprzedni wynik i dodaj wiersz z tym samym AC oraz nową wersją lub datą próby. Bez dowodu nie zamykaj historii.
4. Dla zmian kodu wykonaj odpowiednie kontrole z [04.5](zakrzewski-ai-standardy-programistyczne.md), przegląd zmian i test regresji poprawianego błędu. Dla zmian wizualnych uwzględnij telefon, komputer i oba motywy. Przy treściach potwierdź akceptację autora. Każda historia wymaga także dowodu wymienionego pod jej tabelą.
5. Odbiór US32 obejmuje 31 historii MVP wraz z US32. US33 sprawdź po każdym wdrożeniu, US27 po pierwszym miesiącu, US34 przed podłączeniem AI. Osiągnięcie celów pomiarowych i poprawność raportu oceniaj oddzielnie. Minimalną próbkę N14 ustal przed włączeniem pomiarów. Decyzję o wydaniu podejmuje Sebastian.

## EP01 · Publikowanie z MDX

### US01 · Walidacja wpisu

**Etap** MVP · **Wymaga** — · **Powiązania historii** F14 Q07 N17 N22 T05

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC01-P | Wpis ma unikalny slug, pełne dane i lokalną okładkę | Uruchom walidację | Wpis przechodzi i trafia do katalogu publicznego |
| AC01-N | Kopie wpisu mają kolejno nieznany status, obcy import, powtórzony slug i brak okładki | Zbuduj każdą osobno | Każda próba zatrzymuje wydanie i wskazuje przyczynę bez ujawnienia treści |
| AC01-B | Data aktualizacji jest równa dacie publikacji | Powtórz próbę po cofnięciu aktualizacji o dzień | Równe daty przechodzą, wcześniejsza aktualizacja powoduje błąd |

**Dowód ukończenia** — Raport walidatora z nazwą pliku, polem i regułą oraz wynikiem poprawnej kompilacji.

### US02 · Prywatny szkic

**Etap** MVP · **Wymaga** US01 · **Powiązania historii** F14 F12 Q07 N17 T05

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC02-P | Trzy publikacje i szkic z unikalnym znacznikiem oraz grafiką | Porównaj podgląd autora i publiczną kompilację | Autor widzi szkic, publicznie dostępne są tylko trzy wpisy |
| AC02-N | Gość zna slug szkicu i ścieżkę ilustracji | Otwórz oba adresy i sprawdź HTML, dane React, JS, indeks, mapę i RSS | Adresy zwracają 404, znacznik i ilustracja są nieobecne w wynikach budowy |
| AC02-B | Wcześniej publiczny wpis stracił status | Zbuduj ponownie w tym samym katalogu roboczym | Brak statusu oznacza szkic, poprzedni wpis i jego osobna ilustracja znikają z wydania |

**Dowód ukończenia** — Raport T05 z listą sprawdzonych artefaktów i kodami HTTP.

### US03 · Wspólny katalog

**Etap** MVP · **Wymaga** US02 · **Powiązania historii** F14 Q06 N15 T05

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC03-P | Katalog zawiera wpisy z różnych dni | Zbuduj listy i otwórz pierwszy tekst | Najnowszy jest pierwszy, karta i indeks wskazują ten sam adres i czas co artykuł |
| AC03-N | Zmieniono wyłącznie tytuł publikacji | Przebuduj katalog | Stary URL nadal otwiera wpis, brak drugiej pozycji i starego tytułu w indeksie |
| AC03-B | Dwa wpisy z tego samego dnia mają 200 i 201 słów | Porównaj kolejność i czas | Slugi są rosnące, odpowiednie czasy wynoszą 1 i 2 minuty |

**Dowód ukończenia** — Zestawienie slugów, kolejności, adresów i czasów na kartach, we wpisach i indeksie.

### US04 · RSS i widoczność

**Etap** MVP · **Wymaga** US03 · **Powiązania historii** F12 F14 Q06 N15 N16 T05 T06

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC04-P | Wydanie publiczne ma trzy teksty | Sprawdź RSS, mapę, canonical, Open Graph, Article i profil autora | Każdy wpis ma jeden adres w każdym wykazie, daty i Person odpowiadają stronie, profil ma ProfilePage, favicon i grafika działają |
| AC04-N | Istnieją szkic, podgląd i filtrowana lista | Sprawdź publiczne wykazy i dostęp do podglądu | Brak tych wariantów w RSS i mapie, podgląd wymaga dostępu i ma noindex |
| AC04-B | Tytuł zawiera znak & i cudzysłów | Zmień tytuł i ponownie odczytaj RSS parserem | Parser odtwarza tytuł, identyfikator wpisu pozostaje stały |

**Dowód ukończenia** — Zapis walidacji XML, HTML i danych strukturalnych dla podglądu i produkcji.

## EP02 · Pierwsza wizyta i wygląd

### US05 · Nawigacja

**Etap** MVP · **Wymaga** — · **Powiązania historii** F01 Q01 Q02 N02 N06 T01

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC05-P | Telefon na stronie artykułu | Otwórz menu i wybierz Laboratorium | Menu przesuwa treść, po wyborze zamyka się i otwiera właściwy widok |
| AC05-N | Menu jest otwarte | Zamknij je kolejno przez Escape i krzyżyk | Adres się nie zmienia, fokus wraca do przycisku |
| AC05-B | Fokus jest na przycisku menu | Poszerz okno do pełnej nawigacji | Fokus trafia na Artykuły, dalej są Laboratorium i O mnie, logo prowadzi na start |

**Dowód ukończenia** — Nagranie nawigacji klawiaturą i kolejności fokusu po zmianie szerokości.

### US06 · Motyw i typografia

**Etap** MVP · **Wymaga** US05 · **Powiązania historii** F13 Q03 Q01 N03 N07 N08 T01

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC06-P | Pierwsza wizyta bez zapisanego wyboru | Przełącz z jasnego na ciemny i wróć po odświeżeniu | Wybór pozostaje ciemny, kolory korzystają z tokenów, fonty to Playfair Display, Inter i Lora |
| AC06-N | Zapis preferencji jest zablokowany | Zmień motyw na filtrowanej liście i podczas lektury | Bieżący widok zmienia motyw bez błędu, utraty filtrów i skoku przewijania |
| AC06-B | Ten sam ekran i skala na starcie oraz w biogramie | Porównaj każdy portret przed i po przełączeniu | Plik, kadr, kolor, jasność i kontrast każdego zdjęcia pozostają identyczne |

**Dowód ukończenia** — Porównanie portretów i stylów w obu motywach przy tej samej szerokości.

### US07 · Karta artykułu

**Etap** MVP · **Wymaga** US03 US06 · **Powiązania historii** F02 F03 E04 Q03 N07 N23 T04

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC07-P | Karta ma tytuł, etykietę i czas | Ustaw fokus i otwórz kartę | Jeden link i jeden przystanek Tab, widoczny podkreślony tytuł prowadzi do właściwego tekstu |
| AC07-N | Serwer obrazu nie odpowiada | Załaduj kartę | Miejsce ilustracji nie zapada się, tytuł i link działają |
| AC07-B | Najdłuższy tytuł przy 1024 px | Sprawdź oba motywy i nazwę linku | Pełny tytuł jest widoczny, dekoracyjny obraz z pustym alt nie powiela nazwy |

**Dowód ukończenia** — Zrzuty kart przy 1024 px oraz zapis przejść klawiszem Tab.

### US08 · Strona główna

**Etap** MVP · **Wymaga** US07 · **Powiązania historii** F02 F13 Q03 N07 N08 T01

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC08-P | Są trzy publiczne teksty | Otwórz start i sprawdź obie akcje | Imię, nazwisko, pełne hasło i portret są widoczne, akcje prowadzą do /artykuly i /o-mnie, karty mają układ 1+2 w siatce 52% + 44% |
| AC08-N | Dodano nowszy szkic | Odśwież stronę główną | Szkic nie wypiera publicznych tekstów, trzy slugi są różne |
| AC08-B | Widok ma 760 px | Poszerz go do 761 px | Portret przechodzi spod akcji obok wprowadzenia, hasło „Zrozumieć AI. Zrozumieć przyszłość.” jest kompletne |

**Dowód ukończenia** — Zrzuty strony głównej i lista adresów kart oraz obu akcji hero.

## EP03 · Archiwum i powrót do listy

### US09 · Przeglądanie archiwum

**Etap** MVP · **Wymaga** US07 · **Powiązania historii** F03 Q02 N05 T02

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC09-P | Archiwum zawiera osiem wpisów | Otwórz listę i wybierz „Pokaż więcej” | Po wyróżnieniu i sześciu kartach dochodzi ósma, kolejność i unikalność są zachowane, przycisk znika |
| AC09-N | Archiwum nie zawiera publikacji | Otwórz listę | Widać informację o braku publikacji, brak pustego wyróżnienia i przycisku doładowania |
| AC09-B | Katalog ma kolejno trzy i siedem tekstów | Sprawdź widok na komputerze | Dwie karty pod wyróżnieniem mają równe kolumny, przy siedmiu wpisach widoczna jest pełna porcja bez przycisku |

**Dowód ukończenia** — Lista slugów i liczby kart przed doładowaniem i po nim.

### US10 · Filtry w adresie

**Etap** MVP · **Wymaga** US09 · **Powiązania historii** F04 F03 Q02 N06 T02

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC10-P | Dostępne są różne kategorie i formaty | Wybierz AI i Eksperyment, otwórz skopiowany URL | Widać oba wybory, liczbę i wyłącznie wspólne dopasowania bez wyróżnienia |
| AC10-N | Adres zawiera nieznaną kategorię i poprawny format | Odśwież stronę | Format nadal działa, błędna kategoria jest pominięta |
| AC10-B | Wybrano dwa filtry po doładowaniu kart | Usuń jeden, a potem ostatni | Pierwsza zmiana zachowuje drugi wybór i resetuje porcję, ostatnia przywraca /artykuly i wyróżnienie, fokus wraca do kontrolki |

**Dowód ukończenia** — Adresy i aktywne wybory po odświeżeniu oraz usunięciu każdego filtra.

### US11 · Powrót po lekturze

**Etap** MVP · **Wymaga** US10 US13 · **Powiązania historii** F04 Q01 Q02 N02 N06 T02

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC11-P | Ósma karta jest widoczna po doładowaniu | Otwórz ją i wróć historią | Osiem unikalnych kart jest dostępnych, wybrana karta widoczna z fokusem |
| AC11-N | Pamięć sesji jest niedostępna | Wróć do adresu z dwoma filtrami | Lista pozostaje użyteczna, oba poprawne filtry wynikają z URL |
| AC11-B | Siódmy wynik filtrowania leży w drugiej porcji | Otwórz go, obróć telefon i wróć | Właściwa porcja jest odsłonięta przed przywróceniem fokusu, karta jest widoczna |

**Dowód ukończenia** — Nagranie T02 obejmujące przewinięcie, fokus i historię przeglądarki.

### US12 · Pusta lista i odświeżanie

**Etap** MVP · **Wymaga** US10 · **Powiązania historii** F04 E01 E02 E03 Q01 N02 T04

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC12-P | Dwa filtry nie mają wspólnych wyników | Wybierz „Wyczyść filtry” po komunikacie o braku publikacji | Wraca pełna lista z wyróżnieniem i aktualną liczbą |
| AC12-N | Dane listy są niedostępne w próbie błędu | Ponów z tymi samymi ustawieniami po przywróceniu danych | Alert ustępuje, liczba wyników zostaje ogłoszona, wybory pozostają |
| AC12-B | Pierwsze dane i odświeżenie są opóźnione | Zmień filtr dwa razy i zwróć pierwszą odpowiedź na końcu | Szkielet występuje tylko przed pierwszym wynikiem, poprzednia lista zostaje podczas odświeżania, ostatni wybór wygrywa |

**Dowód ukończenia** — Zapis zmian listy i komunikatów dostępności dla kontrolowanych opóźnień.

## EP04 · Lektura i zaufanie do autora

### US13 · Treść w HTML

**Etap** MVP · **Wymaga** US03 US06 · **Powiązania historii** F05 E04 Q06 N15 N23 T03

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC13-P | Publiczny artykuł ma źródła | Wyłącz JavaScript i otwórz URL | Tytuł, lead, tekst, podpis, daty, czas, ilustracja i linki do źródeł są dostępne |
| AC13-N | Nie udało się pobrać ilustracji | Odczytaj tekst i otwórz źródło | Rezerwacja miejsca pozostaje, treść i odnośnik działają |
| AC13-B | Wpis nie ma źródeł ani aktualizacji | Otwórz go bez skryptów | Brak pustej sekcji źródeł i fikcyjnej daty aktualizacji |

**Dowód ukończenia** — Zapis publicznego HTML i odnośników otwartych bez JavaScriptu.

### US14 · Nawigacja w tekście

**Etap** MVP · **Wymaga** US07 US13 · **Powiązania historii** F05 F06 Q01 N02 T03

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC14-P | Długi materiał ma kilka nagłówków | Wybierz drugi w spisie | Spis zamyka się, fragment URL wskazuje widoczny nagłówek z fokusem |
| AC14-N | Krótka publikacja nie ma śródtytułów | Otwórz artykuł | Nie pojawia się pusta kontrolka spisu |
| AC14-B | Dokładnie trzy publikacje na telefonie | Odczytaj „Czytaj także” | Dwa różne pozostałe teksty są ułożone pionowo, bieżący jest wykluczony |

**Dowód ukończenia** — Lista fragmentów URL, przejść fokusu i slugów rekomendacji.

### US15 · Udostępnianie

**Etap** MVP · **Wymaga** US13 · **Powiązania historii** F05 E04 Q01 N02 T04

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC15-P | Brak panelu systemowego, schowek dostępny | Wybierz „Kopiuj link” | Stały adres trafia do schowka, potwierdzenie pojawia się po zapisie |
| AC15-N | Przeglądarka odmawia zapisu | Spróbuj skopiować link | Pojawia się zaznaczalny adres bez fałszywego potwierdzenia |
| AC15-B | System obsługuje udostępnianie | Otwórz panel i anuluj | Pozostajesz w artykule bez komunikatu błędu lub sukcesu |

**Dowód ukończenia** — Zapis udanego kopiowania, odmowy i anulowania panelu.

### US16 · Biogram i kontakt

**Etap** MVP · **Wymaga** US13 · **Powiązania historii** F11 F13 Q03 N08 T07

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC16-P | Biogram i adres są zatwierdzone | Przejdź z podpisu do „Napisz do mnie” | Biogram opisuje SellGenius i Settia AI, adres jest czytelny, kopiowalny i otwiera obsługę poczty |
| AC16-N | Profil społecznościowy nie ma potwierdzonego adresu | Sprawdź biogram i stopkę | Brak pustego odnośnika i niedokończonej sekcji |
| AC16-B | Wąski ekran i bezpośredni adres /o-mnie#kontakt | Odśwież stronę | Nagłówek kontaktu jest widoczny i adres mieści się w kolumnie |

**Dowód ukończenia** — Spis potwierdzonych kanałów i zapis przejścia od podpisu do kontaktu.

### US17 · Stopka, prywatność i 404

**Etap** MVP · **Wymaga** US04 US05 US09 · **Powiązania historii** F12 Q06 N16 T07

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC17-P | Stopka i polityka są dostępne | Otwórz RSS, politykę, wybierz jej sekcję i wróć na górę | RSS działa, numerowana sekcja uzyskuje fokus, powrót przenosi fokus na początek strony |
| AC17-N | Adres nie istnieje lub należy do szkicu | Pobierz każdy adres bez przekierowania | HTTP 404, oryginalny URL oraz linki do startu i archiwum bez danych szkicu |
| AC17-B | Spis polityki jest widoczny na komputerze | Zwęź okno do telefonu | Spis rozwija się w kolumnie, wszystkie sekcje i linki stopki pozostają dostępne |

**Dowód ukończenia** — Raport HTTP oraz przejścia klawiaturą przez stopkę i politykę.

## EP05 · Laboratorium

### US18 · Lista serii

**Etap** MVP · **Wymaga** US07 · **Powiązania historii** F07 E02 Q02 N05 T02 T06

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC18-P | Seria obejmuje eksperymenty i analizy z różnych kategorii | Otwórz Laboratorium | Najnowszy eksperyment pokazuje pytanie, status, czas i link, pozostałe materiały występują raz |
| AC18-N | Seria zawiera tylko analizy | Wyświetl listę | Nie ma nagłówka „Najnowszy eksperyment” ani błędnej etykiety, analizy są dostępne |
| AC18-B | Opublikowano tylko jeden plan | Sprawdź widok mobilny | Widać plan i link, brak pustego „Więcej z laboratorium” |

**Dowód ukończenia** — Zestawienie kolejności, etykiet i linków dla trzech wariantów serii.

### US19 · Plan badania

**Etap** MVP · **Wymaga** US13 US18 · **Powiązania historii** F07 F08 F14 T06

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC19-P | Plan zawiera pytanie, metodę, warunki i kryterium sukcesu | Otwórz go z listy | „Plan eksperymentu” i „Zobacz plan” prowadzą do zgodnego opisu bez deklarowanych wyników |
| AC19-N | Eksperyment nie ma pytania albo etapu | Sprawdź oba warianty w walidatorze | Każdy zatrzymuje publikację i wskazuje brakujące pole |
| AC19-B | Plan ma próby A i B | Otwórz go przy 320 px | Próby czyta się kolejno od A do B bez przewijania całej strony w poziomie |

**Dowód ukończenia** — Podgląd planu, karty oraz kolejności prób na telefonie.

### US20 · Aktualizacja wyników

**Etap** MVP · **Wymaga** US19 US04 US09 US22 · **Powiązania historii** F08 F14 Q06 N16 T06

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC20-P | Istnieje opublikowany plan na danych testowych | Dodaj wyniki z datą, wersją modelu, narzędziami, poleceniem i liczbą prób | „Zobacz wyniki” prowadzi do porównania oczekiwań i obserwacji, ograniczeń i wniosków |
| AC20-N | Materiał ma etykietę wyników, lecz brakuje obserwacji | Przeprowadź przegląd redakcyjny | Autor nie zatwierdza wyników, publicznie pozostaje plan |
| AC20-B | Ten sam tekst występuje w archiwum, serii, Spotlight i RSS | Zaktualizuj etap bez zmiany slugu | W każdym miejscu występuje raz, URL, pierwsza data i identyfikator RSS pozostają stałe |

**Dowód ukończenia** — Porównanie dat, slugów, etykiet i identyfikatora RSS przed aktualizacją i po niej.

## EP06 · Wyszukiwanie Spotlight

### US21 · Lokalny indeks

**Etap** MVP · **Wymaga** US03 · **Powiązania historii** F10 F14 Q04 Q07 N10 N17 T03 T05

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC21-P | Trzy teksty mają „mówi” odpowiednio w tytule, tagu i treści | Wpisz „ MOWI ”, a następnie porównaj „łódź” i „lodz” | Obowiązuje kolejność tytuł, tag, treść, oba warianty drugiej frazy zwracają te same slugi |
| AC21-N | Tylko szkic zawiera unikalną frazę | Przeszukaj indeks i sprawdź jego zawartość | Brak wyniku, frazy i adresu szkicu |
| AC21-B | Jeden tekst pasuje w trzech polach, filtr tła go wyklucza | Otwórz panel i wpisuj kolejne litery | Przed otwarciem 0 KiB indeksu, potem jedno pobranie bieżącej wersji i jeden wynik dla tekstu |

**Dowód ukończenia** — Ślad żądań i uporządkowana lista slugów dla fraz testowych.

### US22 · Obsługa Spotlight

**Etap** MVP · **Wymaga** US05 US13 US21 · **Powiązania historii** F09 F10 Q01 Q02 N02 N06 T03

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC22-P | Strona jest przewinięta | Sprawdź lupę, Ctrl+K i ⌘K na właściwych platformach, użyj strzałek i Enter | Jeden dialog z fokusem pola i propozycjami, aktywny wynik jest odczytywany, Enter otwiera nagłówek wpisu |
| AC22-N | Brak dopasowań | Naciśnij Enter, Tab, Shift+Tab i Escape | Enter nie zmienia adresu, fokus pozostaje w dialogu do zamknięcia, wraca do wywołującego wraz z pozycją strony |
| AC22-B | Telefon z otwartą klawiaturą ekranową | Przewiń długie wyniki i dotknij ostatniego | Pole i zamknięcie pozostają dostępne, przewijany jest panel, dotknięcie otwiera wybrany tekst |

**Dowód ukończenia** — Nagranie klawiatury, czytnika i ekranu telefonu.

### US23 · Brak wyniku i awaria

**Etap** MVP · **Wymaga** US09 US22 · **Powiązania historii** F09 E01 E02 E03 Q08 N23 T04

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC23-P | Nie ma trafień dla wpisanej frazy | Wyczyść frazę, potem powtórz próbę i wybierz archiwum | Fraza pozostaje do wyczyszczenia, wracają propozycje i fokus pola, link otwiera pełną listę |
| AC23-N | Pobranie indeksu kończy się błędem | Przywróć indeks i wybierz „Spróbuj ponownie” | Alert i link do archiwum są dostępne podczas awarii, po sukcesie znika alert i słychać liczbę wyników dla zachowanej frazy |
| AC23-B | Ponowienie trwa, użytkownik zmienia frazę | Zakończ starszą operację po nowszej | Liczy się ostatnia fraza, szkielet nie przejmuje fokusu, wcześniejsze dane nie zastępują aktualnych |

**Dowód ukończenia** — Nagranie T04 i sekwencja alertów oraz statusów.

## EP07 · Odbiór jakości i pomiary

### US24 · Dostępność i układ

**Etap** MVP · **Wymaga** US08 US11 US12 US14 US15 US16 US17 US20 US23 · **Powiązania historii** Q01 Q02 Q03 N01 N02 N03 N04 N05 N06 N07 N08 T01 T02 T03 T04 T07

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC24-P | Kompletne widoki w obu motywach | Wykonaj T01–T04 i T07 klawiaturą i czytnikiem oraz audyt WCAG 2.2 A i AA | Każde mające zastosowanie kryterium ma wynik i dowód, brak naruszeń, fokus i odczyt zachowują kolejność |
| AC24-N | Próba kontrolna zawiera pułapkę fokusu lub zbyt niski kontrast | Przeprowadź audyt na kopii | Wykryte naruszenie blokuje pozytywny odbiór do poprawki i ponownej próby |
| AC24-B | Co najmniej cztery karty pod wyróżnieniem | Sprawdź 320, 390, 760, 761, 1023, 1024, 1200, 1440 i 3440 px, obrót, tekst 200% i ograniczony ruch | Archiwum ma 1, 2 i 3 kolumny od odpowiednio 320, 761 i 1024 px, seria maksymalnie 2, kontener do 1216 px, tekst do 720 px, bez utraty treści i stanu |

**Dowód ukończenia** — Protokół N01–N08 dla obu motywów z listą urządzeń, wynikami ręcznymi i pomiarami.

### US25 · Wydajność i skala

**Etap** MVP · **Wymaga** US08 US09 US13 US18 US22 · **Powiązania historii** Q04 N09 N10 N11 N12

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC25-P | Produkcyjna kompilacja startu, archiwum, wpisu i Laboratorium | Wykonaj po trzy zimne wejścia na telefonie i komputerze | Każdy profil i trasa mają trzy wyniki, mediany LCP i CLS, transfer i porównanie lub pierwszą bazę |
| AC25-N | Indeks pobiera się przed otwarciem albo transfer przekracza budżet roboczy | Zbadaj osobno oba przypadki | Wczesny indeks narusza N10, przekroczenie N11 wymaga powtórki i opisanej kalibracji |
| AC25-B | Katalogi mają 3, 50 i 500 wpisów publicznych | Porównaj kompilację, mapę, indeks i czas do wyników | Liczby unikalnych slugów wpisów są zgodne, zapisano czasy budowy, rozmiary indeksu i czas wyszukiwania |

**Dowód ukończenia** — Raport 24 zimnych wejść oraz tabela kalibracji transferu i wzrostu katalogu.

### US26 · Pomiar drugiej lektury

**Etap** MVP · **Wymaga** US14 US16 US17 US23 · **Powiązania historii** Q05 Q07 N13 N20

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC26-P | Cztery mierzalne odsłony z rekomendacjami, dwie prowadzą do innych wpisów | Potwierdź otwarcia i odbiór LCP, CLS oraz INP po interakcji | Wskaźnik wynosi 2/4 czyli 50%, metryki mają typ strony i urządzenia |
| AC26-N | Użytkownik tylko klika link, zmienia motyw, szuka i klika e-mail | Porównaj zdarzenia i logi z uzgodnioną polityką | Brak drugiej lektury, dodatkowej odsłony, surowej frazy i klawiszy, kliknięcie e-mail nie oznacza potwierdzonego kontaktu |
| AC26-B | Jedna odsłona daje dwa potwierdzone przejścia, druga nie ma rekomendacji | Policz wskaźnik dla tej pary | Licznik i mianownik wynoszą po jednym, przy zerowym mianowniku raport oznacza brak danych |

**Dowód ukończenia** — Zanonimizowane zdarzenia, uzgodniona retencja, treść polityki i kontrolny rachunek.

### US27 · Ocena po pierwszym miesiącu

**Etap** Po starcie · **Wymaga** US32 · **Powiązania historii** Q05 N14

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC27-P | Minął pierwszy miesiąc i uzgodniono minimalną liczebność | Policz p75 osobno dla telefonów i komputerów | Raport obejmuje LCP, INP, CLS, drugą lekturę i wyniki Spotlight wraz z oceną jakości danych |
| AC27-N | Grupa ma mniej próbek niż uzgodnione minimum | Wygeneruj raport | Grupa ma status „brak danych”, wynik drugiego urządzenia jej nie zastępuje |
| AC27-B | Wystarczająca próbka ma p75 równe 2,5 s, 200 ms i 0,1 | Porównaj wartości z N14 i powtórz z CLS 0,11 | Wartości graniczne spełniają cele, CLS 0,11 jest oznaczony jako przekroczenie |

**Dowód ukończenia** — Raport miesięczny z okresem, liczebnością każdej grupy, jednym tematem i jedną ścieżką do poprawy.

## EP08 · Bezpieczne wydanie i utrzymanie

### US28 · Kontrola zmiany

**Etap** MVP · **Wymaga** US02 · **Powiązania historii** F14 Q07 Q08 N18 N19 N22 T05

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC28-P | Poprawna zmiana w chronionej gałęzi roboczej | Sprawdź podgląd, CI, MFA, ochronę gałęzi docelowej i uprawnienia | Autor może ocenić wersję, tylko zatwierdzone scalenie uruchamia pojedyncze wydanie Vercel |
| AC28-N | Wpis testowy ma wadliwe metadane | Uruchom GitHub Actions | CI pokazuje plik i powód, blokuje wydanie, poprzednia produkcja pozostaje dostępna |
| AC28-B | Podgląd pochodzi ze zmiany zależności lub konfiguracji | Sprawdź izolację oraz raporty sekretów, zależności, HTTPS i nagłówków | Brak dostępu do produkcyjnych poświadczeń, wyniki podlegają niezależnemu przeglądowi |

**Dowód ukończenia** — Raport CI, ustawienia ochrony i podgląd z identyfikatorem zmiany bez sekretów.

### US29 · Cofnięcie i odtworzenie

**Etap** MVP · **Wymaga** US08 US13 US21 US28 · **Powiązania historii** Q08 N24 N25 T08

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC29-P | Poza produkcją wersja B zastąpiła A | Przywróć A i sprawdź start, artykuł i indeks | Wszystkie odpowiadają wersji A, przed ponownym wdrożeniem przyczyna B jest poprawiona w Git |
| AC29-N | W kopii testowej uszkodzono ilustrację | Porównaj sumy z wykazem i spróbuj odtworzenia | Niezgodność wskazuje plik, próba pozostaje niezaliczona do odzyskania poprawnej kopii |
| AC29-B | Ostatni odzyskiwalny stan jest sprzed 24 godzin | Odtwórz repozytorium i ilustracje w izolacji, zbuduj i otwórz wpis z obrazem | Poprawne odtworzenie w 4 godziny od potwierdzenia spełnia cel, przekroczenie któregokolwiek limitu jest raportowane |

**Dowód ukończenia** — Dwa osobne protokoły N24 i N25 z czasami, wersjami, datą kopii i sumami plików.

### US30 · Alarm o awarii

**Etap** MVP · **Wymaga** US28 · **Powiązania historii** Q08 N26

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC30-P | Monitor sprawdza start i stały wpis poza produkcją | Wywołaj dwa kolejne błędy i przywróć usługę | Po drugim błędzie właściciel otrzymuje alarm, potem potwierdzenie powrotu, zapisano czasy i odbiór błędu aplikacji |
| AC30-N | HTTP 200 nie zawiera kontrolnego fragmentu na jednej stronie | Oceń próbę, potem wykonaj poprawny pomiar | Pierwsza próba jest błędna i obniża dostępność, pojedynczy błąd nie uruchamia alarmu o serii |
| AC30-B | Zaplanowano 10 prób, wykonano 9, poprawnych było 8 | Oblicz oba wskaźniki i sprawdź alerty kosztowe | Dostępność to 8/9, pokrycie 9/10, przerwa nie jest sukcesem, odbiorca alertów kosztowych jest wskazany |

**Dowód ukończenia** — Dziennik prób co minutę, odbioru alarmu, powrotu usługi oraz konfiguracji błędów i kosztów.

### US31 · Materiały premierowe

**Etap** MVP · **Wymaga** US16 US19 · **Powiązania historii** F02 F05 F07 F11 F14 Q03 N07 N08 T05

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC31-P | Gotowe są trzy teksty, w tym plan z Laboratorium | Sprawdź warianty żartu i źródła, plan z kalendarzem, rachunek z datą i jednostkami oraz biogram i kontakt | Autor potwierdza materiały i prawa, plan bez wykonanej próby pozostaje planem |
| AC31-N | Brakuje prawa do jednej okładki lub zatwierdzonego kontaktu | Oceń gotowość materiałów | Brak jest wskazany w protokole i komplet nie otrzymuje akceptacji |
| AC31-B | Portret ma 1200 × 1500 px, okładki 1600 × 1200 px | Sprawdź źródła, opisy i mobilne kadry, potem zmniejsz szerokość jednej okładki o piksel | Pierwszy zestaw spełnia wymiary portretu i minima okładek przy dobrym kadrze, mniejszy plik wymaga wymiany |

**Dowód ukończenia** — Zgoda autora, wykaz praw, rozmiary źródeł i kadry mobilne trzech publikacji.

### US32 · Decyzja o wydaniu

**Etap** MVP · **Wymaga** US24 US25 US26 US29 US30 US31 · **Powiązania historii** F14 Q06 Q07 Q08 N15 N16 N17 N18 N19 N20 N22 T01 T02 T03 T04 T05 T06 T07 T08

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC32-P | Wszystkie zależności są gotowe dla kandydata do wydania | Zweryfikuj T01–T08, wymagania wydania, prywatność, DNS, HTTPS, przekierowania i indeksowanie | Dowody dotyczą ocenianej wersji, właściciel zapisuje decyzję, ruch i indeksowanie możliwe po zgodzie |
| AC32-N | Brakuje dowodu T05 albo po poprawce zmieniła się kompilacja | Porównaj identyfikatory i zakres poprawki | Odbiór pozostaje otwarty do uzupełnienia dowodu i ponowienia dotkniętych prób |
| AC32-B | Przed premierą nie ma jeszcze danych z wizyt | Sprawdź konfigurację pomiarów i datę przeglądu | N13 ma dowód kontrolny, N14 i N27 pozostają do wykonania po uruchomieniu |

**Dowód ukończenia** — Protokół decyzji Sebastiana dla wersji, urządzeń i dowodów T01–T08 z terminem przeglądu danych.

### US33 · Kontrola produkcji

**Etap** Po starcie · **Wymaga** US32 · **Powiązania historii** Q08 N27

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC33-P | Zatwierdzona wersja obsługuje ruch | Na telefonie poza kontem autora otwórz start, artykuł, Spotlight i błędny adres | Strony działają przez HTTPS, indeks odpowiada wersji, błędna trasa zwraca HTTP 404 |
| AC33-N | Strona zwraca 200, ale indeks pochodzi z poprzedniej wersji | Porównaj kontrolny tekst i wyniki | Kontrola wykrywa niespójność, rejestruje incydent i wymaga sprawdzenia po naprawie |
| AC33-B | Miesięczna dostępność wynosi dokładnie 99,5% | Porównaj z celem i podaj pokrycie pomiarów | Cel jest osiągnięty, luki pozostają widoczne, raport zawiera czas niedostępności, przyczyny, czasy napraw i koszty |

**Dowód ukończenia** — Protokół HTTPS dla każdej wersji i miesięczne zestawienie dostępności, kosztów i napraw.

### US34 · Dostęp usług AI

**Etap** Przed integracją AI · **Wymaga** — · **Powiązania historii** Q07 N21

| ID | Given · Warunki | When · Czynność | Then · Oczekiwany wynik |
|---|---|---|---|
| AC34-P | Przed integracją skonfigurowano odrębne role testowe | Sprawdź odczyt raportów i propozycję redakcyjną | Agent raportujący widzi tylko agregaty, redakcyjny przygotowuje zmianę do oceny autora |
| AC34-N | Agent próbuje zatwierdzić własną zmianę lub opublikować ją bez autora | Sprawdź odmowę w izolowanym środowisku | Obie akcje są zablokowane, wersja publiczna pozostaje bez zmian |
| AC34-B | Usługa osiąga ustalony limit kosztowy | Sprawdź działanie limitu i odłącz integrację | Nie powstają dalsze płatne wywołania, ręczna publikacja i lokalne wyszukiwanie pozostają dostępne |

**Dowód ukończenia** — Macierz uprawnień, limity, wynik próby odmowy i instrukcja odłączenia usługi.

