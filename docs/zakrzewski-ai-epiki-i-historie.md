# zakrzewski.ai · Epiki i historie użytkowników

**04.7 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**

Osiem epików zawiera 31 historii potrzebnych do decyzji o wydaniu, dwie kontrole po uruchomieniu i jedną warunkową dotyczącą integracji AI. Podział zakresu został zatwierdzony. Numer historii nie wyznacza kolejności realizacji. Kolumna „Wymaga” wskazuje bezpośrednie zależności potrzebne do zakończenia historii. Pracę na danych testowych można rozpocząć wcześniej.

**Pierwszy działający fragment.** Po inicjalizacji repozytorium połącz US01–US03 z US05–US06 i US13. Autor sprawdzi wpis i szkic, a czytelnik otworzy publiczny artykuł bez JavaScriptu. Następnie US07 i US08 udostępnią wejście ze strony głównej. US28 można rozwijać równolegle po US02.

**Zakres wydania.** US32 zbiera wyniki odbioru. US33 następuje bezpośrednio po wdrożeniu, US27 po pierwszym miesiącu. US34 obowiązuje przed podłączeniem usługi AI. Wyszukiwanie MVP jest lokalne. Funkcje odłożone w [PRD §3](zakrzewski-ai-prd.md) pozostają poza planem wdrożenia.

**Jak czytać odwołania.** F, E, Q i T pochodzą z PRD, N z [NFR](zakrzewski-ai-nfr.md). T wskazuje udział w próbie całej ścieżki. Zakres zachowania opisuje [specyfikacja](zakrzewski-ai-specyfikacja-funkcjonalna.md). Dla „Pokaż więcej” obowiązuje sześć kart poza wyróżnieniem według zatwierdzonego 04.4, choć PRD §9 wymieniało tę decyzję jako otwartą. Szczegółowe kryteria zawiera [04.8](zakrzewski-ai-kryteria-akceptacji.md). Historie pozostają w dokumentacji do etapu Linear.

## EP01 · Publikowanie z MDX

Autor przygotowuje treść w Git i może sprawdzić, co dokładnie trafi do wydania.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US01 · Walidacja wpisu**<br>Jako autor chcę poznać błąd przed publikacją, aby poprawić właściwe pole bez szukania w logach. | Sprawdź metadane, daty, slug i ilustracje. Podaj plik i regułę. Odrzuć nieznany status oraz niedozwolone importy. | — | F14 Q07 N17 N22 T05 |
| **US02 · Prywatny szkic**<br>Jako autor chcę obejrzeć szkic z ilustracją, aby sprawdzić tekst przed ujawnieniem go czytelnikom. | Brak statusu oznacza szkic. Oddziel chroniony podgląd od publicznych plików. Uwzględnij wycofanie opublikowanego tekstu do szkicu. | US01 | F14 F12 Q07 N17 T05 |
| **US03 · Wspólny katalog**<br>Jako autor chcę zmienić artykuł w jednym miejscu, aby uniknąć rozbieżności między kanałami. | Buduj uporządkowany katalog, trwały adres i czas lektury przy 200 słowach na minutę. Z katalogu korzystają kolejne widoki i indeksy. | US02 | F14 Q06 N15 T05 |
| **US04 · RSS i widoczność**<br>Jako czytelnik chcę subskrybować wpisy i udostępniać trwałe odnośniki, aby wracać do aktualnej wersji tekstu. | Wygeneruj RSS, mapę witryny, canonical, metadane udostępniania, Article, Person, ProfilePage i favicon. Indeksowanie wyłącznie zatwierdzonej produkcji. | US03 | F12 F14 Q06 N15 N16 T05 T06 |

## EP02 · Pierwsza wizyta i wygląd

Czytelnik poznaje autora i przechodzi do wybranej publikacji na dowolnym ekranie.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US05 · Nawigacja**<br>Jako czytelnik chcę otworzyć menu również klawiaturą, aby dotrzeć do archiwum, Laboratorium lub biogramu. | Logo prowadzi na start. Menu mobilne przesuwa treść. Escape zamyka menu i oddaje fokus przyciskowi. | — | F01 Q01 Q02 N02 N06 T01 |
| **US06 · Motyw i typografia**<br>Jako czytelnik chcę zapamiętać preferowany motyw, aby kontynuować lekturę w wygodnych warunkach. | Zacznij od jasnego motywu. Zastosuj tokeny Hybrid Editorial oraz kroje Playfair Display, Inter i Lora. Zachowaj filtry, miejsce lektury oraz plik, kolory, jasność, kontrast i kadr obu portretów. | US05 | F13 Q03 Q01 N03 N07 N08 T01 |
| **US07 · Karta artykułu**<br>Jako czytelnik chcę rozpoznać temat i długość tekstu, aby wybrać lekturę również przy braku obrazu. | Wspólna karta zachowuje miejsce ilustracji i dostępny link. Zweryfikuj długi tytuł przy 1024 px. | US03 US06 | F02 F03 E04 Q03 N07 N23 T04 |
| **US08 · Strona główna**<br>Jako nowy czytelnik chcę poznać autora i zobaczyć najnowsze wpisy, aby wybrać tekst lub przejść do biogramu. | Pokaż pełne hasło, portret i obie akcje hero. Dla trzech wpisów pokaż jedną dużą kartę i dwie mniejsze bez powtórzeń, w siatce Hybrid Editorial 52% + 44%. | US07 | F02 F13 Q03 N07 N08 T01 |

## EP03 · Archiwum i powrót do listy

Czytelnik znajduje tekst według tematu i formatu oraz wraca do tej samej pozycji.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US09 · Przeglądanie archiwum**<br>Jako czytelnik chcę odsłaniać kolejne teksty, aby przejrzeć listę bez powtórzeń. | Bez filtrów wyróżnij pierwszy wpis. Dalej pokazuj po sześć kart. Uwzględnij układ pary i ukryj zbędne „Pokaż więcej”. | US07 | F03 Q02 N05 T02 |
| **US10 · Filtry w adresie**<br>Jako czytelnik chcę połączyć kategorię i format, aby przekazać komuś dokładnie tę listę. | Zapisz oba parametry w URL. Pomiń nieznany wybór bez utraty drugiego. Wyłącz wyróżnienie i zresetuj porcję po zmianie. | US09 | F04 F03 Q02 N06 T02 |
| **US11 · Powrót po lekturze**<br>Jako czytelnik chcę wrócić do otwartej wcześniej karty, aby kontynuować przeglądanie bez ponownego przewijania. | Odtwórz filtry i liczbę odsłoniętych kart przed przywróceniem pozycji i fokusu. Sprawdź również obrót telefonu. | US10 US13 | F04 Q01 Q02 N02 N06 T02 |
| **US12 · Pusta lista i odświeżanie**<br>Jako czytelnik chcę wyczyścić filtry lub ponowić próbę, aby odzyskać dostęp do tekstów. | Rozróżnij pierwsze ładowanie, odświeżanie, brak wyników i awarię. Zachowaj ustawienia przy ponowieniu. Starsza odpowiedź nie zastępuje nowej. | US10 | F04 E01 E02 E03 Q01 N02 T04 |

## EP04 · Lektura i zaufanie do autora

Czytelnik poznaje źródła, odnajduje następny artykuł i może skontaktować się z autorem.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US13 · Treść w HTML**<br>Jako czytelnik chcę przeczytać tekst bez JavaScriptu, aby mieć dostęp do treści nawet przy problemach z ładowaniem. | Pokaż tytuł, lead, treść, ilustrację, podpis, daty i czas. Wyświetl istniejące źródła. Zachowaj użyteczne linki. | US03 US06 | F05 E04 Q06 N15 N23 T03 |
| **US14 · Nawigacja w tekście**<br>Jako czytelnik chcę przejść do sekcji i kolejnej lektury, aby zgłębić wybrany temat. | Spis treści przenosi fokus do widocznego nagłówka. Przy trzech wpisach pokaż dwa inne teksty, na telefonie pionowo. | US07 US13 | F05 F06 Q01 N02 T03 |
| **US15 · Udostępnianie**<br>Jako czytelnik chcę skopiować adres tekstu, aby przesłać go dalej mimo odmowy dostępu do schowka. | Zapewnij potwierdzenie kopiowania i ręcznie zaznaczany adres po błędzie. | US13 | F05 E04 Q01 N02 T04 |
| **US16 · Biogram i kontakt**<br>Jako czytelnik chcę przejść z podpisu do autora, aby poznać jego projekty i napisać wiadomość. | Pokaż relacje z SellGenius i Settia AI, zatwierdzone profile oraz działający kontakt. Pomiń brakujące sekcje. | US13 | F11 F13 Q03 N08 T07 |
| **US17 · Stopka, prywatność i 404**<br>Jako czytelnik chcę znaleźć informacje o danych i wyjście z błędnego adresu, aby bezpiecznie wrócić do lektury. | Połącz RSS, prywatność, nawigację i powrót na górę. Dla szkicu i brakującego adresu zwróć HTTP 404 z drogą do startu i archiwum. | US04 US05 US09 | F12 Q06 N16 T07 |

## EP05 · Laboratorium

Czytelnik odróżnia zapowiedź eksperymentu od udokumentowanych wyników.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US18 · Lista serii**<br>Jako czytelnik chcę zobaczyć materiały Laboratorium z różnych kategorii, aby odnaleźć pytanie i etap eksperymentu. | Wyróżnij najnowszy eksperyment. Ukryj pustą sekcję dalszych materiałów. Analiza nie otrzymuje etykiety eksperymentu. | US07 | F07 E02 Q02 N05 T02 T06 |
| **US19 · Plan badania**<br>Jako autor chcę opisać pytanie, warunki i kryterium sukcesu, aby ujawnić sposób oceny przed próbą. | Oznacz plan w artykule, na karcie i liście. Nie publikuj fikcyjnych wyników. | US13 US18 | F07 F08 F14 T06 |
| **US20 · Aktualizacja wyników**<br>Jako czytelnik chcę wrócić pod zapamiętany adres planu, aby porównać założenia z obserwacjami. | Dodaj przebieg, obserwacje, ograniczenia i wnioski. Zachowaj datę pierwszej publikacji i URL. Sprawdź jedną wersję w archiwum, serii, Spotlight i RSS na danych testowych. | US19 US04 US09 US22 | F08 F14 Q06 N16 T06 |

## EP06 · Wyszukiwanie Spotlight

Czytelnik odnajduje materiał bez znajomości pisowni i zachowuje dostęp do archiwum przy awarii.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US21 · Lokalny indeks**<br>Jako czytelnik chcę wyszukać tekst bez polskich znaków, aby trafić do właściwego wpisu także po wpisaniu „mowi”. | Pobierz indeks dopiero przy otwarciu. Normalizuj również ł/l. Sortuj według tytułu, tagów i treści. Usuń duplikaty po slugu. | US03 | F10 F14 Q04 Q07 N10 N17 T03 T05 |
| **US22 · Obsługa Spotlight**<br>Jako czytelnik chcę wybrać wynik klawiaturą lub dotykiem, aby otworzyć publikację bez utraty orientacji. | Lupa, Ctrl+K i ⌘K otwierają pole. Dodaj propozycje, strzałki, Enter oraz Escape z powrotem fokusu i pozycji. Sprawdź klawiaturę ekranową. | US05 US13 US21 | F09 F10 Q01 Q02 N02 N06 T03 |
| **US23 · Brak wyniku i awaria**<br>Jako czytelnik chcę zachować frazę przy awarii, aby ponowić próbę lub otworzyć archiwum. | Rozróżnij szkielet, odświeżanie, zero wyników i błąd. Odrzuć starszą odpowiedź, umożliw wyczyszczenie frazy i ogłoś liczbę wyników po sukcesie. | US09 US22 | F09 E01 E02 E03 Q08 N23 T04 |

## EP07 · Odbiór jakości i pomiary

Właściciel wie, czy serwis jest gotowy dla czytelników i jak ocenić jego działanie.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US24 · Dostępność i układ**<br>Jako czytelnik chcę korzystać z serwisu przy powiększeniu i z czytnikiem ekranu, aby samodzielnie przejść całą ścieżkę. | Sprawdź WCAG 2.2 A i AA, oba motywy, kontrast, fokus, ruch, powiększenie, obrót i szerokości graniczne Q02. Zapisz dowody ręcznych prób. | US08 US11 US12 US14 US15 US16 US17 US20 US23 | Q01 Q02 Q03 N01 N02 N03 N04 N05 N06 N07 N08 T01 T02 T03 T04 T07 |
| **US25 · Wydajność i skala**<br>Jako właściciel chcę poznać koszt ładowania czterech tras, aby wykryć regresję przed wydaniem. | Porównaj trzy zimne próby na telefonie i komputerze. Sprawdź 0 KiB indeksu przed otwarciem. Osobno skalibruj transfer i katalogi 3, 50, 500 wpisów. | US08 US09 US13 US18 US22 | Q04 N09 N10 N11 N12 |
| **US26 · Pomiar drugiej lektury**<br>Jako właściciel chcę sprawdzić przejścia z „Czytaj także”, aby ocenić użyteczność rekomendacji. | Licz najwyżej jedno otwarcie innego tekstu na mierzalną odsłonę z rekomendacjami. Sprawdź zbiorcze zdarzenia kontaktu i wyszukiwania bez fraz. Uzgodnij narzędzie, retencję i prywatność. Potwierdź odbiór LCP, INP i CLS. | US14 US16 US17 US23 | Q05 Q07 N13 N20 |
| **US27 · Ocena po pierwszym miesiącu** · Po starcie<br>Jako właściciel chcę porównać rzeczywiste wizyty, aby wybrać jeden temat i jedną ścieżkę do poprawy. | Raportuj p75 według urządzeń, liczebność i braki danych. Ustal poziom odniesienia dla drugiej lektury oraz wyników Spotlight. | US32 | Q05 N14 |

## EP08 · Bezpieczne wydanie i utrzymanie

Właściciel zatwierdza wersję i potrafi odzyskać serwis po awarii.

| ID i historia | Zakres | Wymaga | Odwołania |
|---|---|---|---|
| **US28 · Kontrola zmiany**<br>Jako autor chcę obejrzeć bezpieczny podgląd przed scaleniem, aby zatrzymać błędne wydanie. | GitHub Actions sprawdza zmianę, w tym wadliwy MDX. Zweryfikuj MFA, gałąź, sekrety, zależności, uprawnienia, nagłówki i izolację podglądu. Vercel wdraża po akceptacji. | US02 | F14 Q07 Q08 N18 N19 N22 T05 |
| **US29 · Cofnięcie i odtworzenie**<br>Jako właściciel chcę przećwiczyć dwa sposoby odzyskania serwisu, aby zareagować na wadliwą wersję lub utratę źródeł. | Poza produkcją cofnij wydanie i sprawdź spójność indeksu. W drugiej próbie odbuduj serwis z niezależnej kopii repozytorium i ilustracji. Zapisz osobne czasy i dowody. | US08 US13 US21 US28 | Q08 N24 N25 T08 |
| **US30 · Alarm o awarii**<br>Jako właściciel chcę odebrać alert o niedostępności, aby rozpocząć naprawę i potwierdzić przywrócenie działania. | Skonfiguruj monitoring dostępności i błędów. Przetestuj drogę alarmu oraz powiadomienie o powrocie usługi poza produkcją. | US28 | Q08 N26 |
| **US31 · Materiały premierowe**<br>Jako autor chcę zatwierdzić trzy opracowane teksty i własne materiały, aby pokazać kompletne wydanie od pierwszej wizyty. | Sprawdź źródła, przykład kosztu i plan eksperymentu z PRD §3. Potwierdź biogram, kontakt, prawa, portret `sebastian-portrait.webp` 1200 × 1500 oraz okładki min. 1600 × 1200 z kadrem mobilnym. | US16 US19 | F02 F05 F07 F11 F14 Q03 N07 N08 T05 |
| **US32 · Decyzja o wydaniu**<br>Jako właściciel chcę ocenić jedną wersję przed otwarciem ruchu, aby świadomie zatwierdzić premierę. | Na finalnym zestawie materiałów powtórz właściwe kontrole i T01–T08. Sprawdź prywatność, domenę, DNS, HTTPS, przekierowania i indeksowanie. Ustal termin oceny danych. Zapisz decyzję Sebastiana i wersję. | US24 US25 US26 US29 US30 US31 | F14 Q06 Q07 Q08 N15 N16 N17 N18 N19 N20 N22 T01 T02 T03 T04 T05 T06 T07 T08 |
| **US33 · Kontrola produkcji** · Po starcie<br>Jako właściciel chcę sprawdzić publiczne adresy po każdym wdrożeniu, aby wykryć różnicę między podglądem a produkcją. | Z telefonu poza kontem autora sprawdź przez HTTPS start, wpis, indeks i HTTP 404. Powiąż wynik z wersją i uruchom procedurę reakcji przy awarii. | US32 | Q08 N27 |
| **US34 · Dostęp usług AI** · Przed integracją AI<br>Jako autor chcę ograniczyć przyszłym agentom dostęp do danych, aby zachować kontrolę nad kosztami i publikacją. | Przed podłączeniem usługi ustal odrębne uprawnienia, limit kosztu oraz możliwość odłączenia. Agent nie zatwierdza własnej zmiany. Sprawdź tę regułę wcześniej, jeśli integracja ma nastąpić przed premierą. | — | Q07 N21 |

## Indeks wymagań i prób

| ID | Powiązane historie |
|---|---|
| E01 | US12, US23 |
| E02 | US12, US18, US23 |
| E03 | US12, US23 |
| E04 | US07, US13, US15 |
| F01 | US05 |
| F02 | US07, US08, US31 |
| F03 | US07, US09, US10 |
| F04 | US10, US11, US12 |
| F05 | US13, US14, US15, US31 |
| F06 | US14 |
| F07 | US18, US19, US31 |
| F08 | US19, US20 |
| F09 | US22, US23 |
| F10 | US21, US22 |
| F11 | US16, US31 |
| F12 | US02, US04, US17 |
| F13 | US06, US08, US16 |
| F14 | US01, US02, US03, US04, US19, US20, US21, US28, US31, US32 |
| N01 | US24 |
| N02 | US05, US11, US12, US14, US15, US22, US24 |
| N03 | US06, US24 |
| N04 | US24 |
| N05 | US09, US18, US24 |
| N06 | US05, US10, US11, US22, US24 |
| N07 | US06, US07, US08, US24, US31 |
| N08 | US06, US08, US16, US24, US31 |
| N09 | US25 |
| N10 | US21, US25 |
| N11 | US25 |
| N12 | US25 |
| N13 | US26 |
| N14 | US27 |
| N15 | US03, US04, US13, US32 |
| N16 | US04, US17, US20, US32 |
| N17 | US01, US02, US21, US32 |
| N18 | US28, US32 |
| N19 | US28, US32 |
| N20 | US26, US32 |
| N21 | US34 |
| N22 | US01, US28, US32 |
| N23 | US07, US13, US23 |
| N24 | US29 |
| N25 | US29 |
| N26 | US30 |
| N27 | US33 |
| Q01 | US05, US06, US11, US12, US14, US15, US22, US24 |
| Q02 | US05, US09, US10, US11, US18, US22, US24 |
| Q03 | US06, US07, US08, US16, US24, US31 |
| Q04 | US21, US25 |
| Q05 | US26, US27 |
| Q06 | US03, US04, US13, US17, US20, US32 |
| Q07 | US01, US02, US21, US26, US28, US32, US34 |
| Q08 | US23, US28, US29, US30, US32, US33 |
| T01 | US05, US06, US08, US24, US32 |
| T02 | US09, US10, US11, US18, US24, US32 |
| T03 | US13, US14, US21, US22, US24, US32 |
| T04 | US07, US12, US15, US23, US24, US32 |
| T05 | US01, US02, US03, US04, US21, US28, US31, US32 |
| T06 | US04, US18, US19, US20, US32 |
| T07 | US16, US17, US24, US32 |
| T08 | US29, US32 |
