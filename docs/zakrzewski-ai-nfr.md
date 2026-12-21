# zakrzewski.ai · Wymagania niefunkcjonalne MVP

**04.3 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**  
Właściciel odbioru — Sebastian Zakrzewski. Podstawa — PRD v0.1, specyfikacja funkcjonalna 04.2 v0.1 i decyzje 02.17 oraz 03.1–03.13. Dokument dotyczy pierwszego wydania polskiego serwisu. Wszystkie próby wdrożeniowe czekają na wykonanie.

## 1. Zasady odbioru

| Etap | Znaczenie |
|---|---|
| Wydanie | Warunek przed publikacją. Nieudana próba lub brak dowodu wymaga poprawki i ponownej weryfikacji. |
| Kalibracja | Ustalenie punktu odniesienia. Pomiar jest obowiązkowy, robocze progi generują ostrzeżenia do czasu ich akceptacji. |
| Produkcja | Kontrola po wdrożeniu. Wyniki z wizyt wymagają odpowiedniej liczby próbek. Brak danych pozostaje osobnym statusem. |
| Rozwój | Sprawdzenie przed włączeniem wskazanego rozszerzenia. Nie opóźnia pierwszego wydania. |

Dla każdej próby zapisać identyfikator wymagania, wersję wdrożenia, datę, środowisko, wynik, dowód i osobę weryfikującą. Raporty nie mogą zawierać kluczy ani treści prywatnych szkiców. W arkuszu odbioru powielić wiersz dla kolejnych urządzeń, motywów i powtórek. Przy poprawce zachować pierwotny wynik.

## 2. Dostępność, układ i wygląd

| ID | PRD | Etap | Próba i warunek zaliczenia | Dowód |
|---|---|---|---|---|
| N01 | Q01 | Wydanie | Sprawdzić wszystkie mające zastosowanie kryteria WCAG 2.2 A i AA w obu motywach na pełnych stronach i ścieżkach. Dla każdego kryterium zapisać wynik albo powód braku zastosowania. Połączyć skan automatyczny i ocenę ręczną. | Macierz kryteriów i raport poprawek |
| N02 | Q01 | Wydanie | Wykonać T01–T04 i T07 klawiaturą oraz z czytnikiem ekranu. Sprawdzić przejście do treści, nazwy, kolejność i widoczność fokusu, zamknięcie dialogu, ogłoszenie wyników i błędu. Brak niedostępnych akcji i pułapek. | Zapis ścieżki z nazwą czytnika i przeglądarki |
| N03 | Q01 | Wydanie | Zmierzyć kontrast faktycznie wyświetlanych par. Zwykły tekst ≥ 4,5:1, duży ≥ 3:1, wymagane elementy identyfikujące kontrolki i stany ≥ 3:1 z uwzględnieniem wyjątków WCAG. Błędy i wybór rozpoznawalne bez koloru. Samodzielne przyciski ikonowe ≥ 44 × 44 px zgodnie z projektem. | Tabela par i wymiary kontrolek |
| N04 | Q01 | Wydanie | Niezależnie sprawdzić tekst 200%, układ przy 320 px CSS, zmianę odstępów wg 1.4.12 i ograniczenie ruchu. Treść oraz akcje dostępne, lektura bez poziomego przewijania. Wyłączone animacje nie blokują menu, filtrów ani Spotlight. | Zrzuty obu motywów i wynik ręczny |
| N05 | Q02 | Wydanie | Dla archiwum z co najmniej czterema kartami pod wyróżnieniem potwierdzić 1 kolumnę do 760 px, 2 powyżej 760 i poniżej 1024 px, 3 od 1024 px. Osobno sprawdzić parę kart i Laboratorium, gdzie są najwyżej dwie kolumny. Kontener ≤ 1216 px, lektura ≤ 720 px. | Pomiary szerokości i liczby kolumn |
| N06 | Q02 | Wydanie | Po obrocie telefonu i zwężeniu okna zachować frazę, filtry, motyw, dostępny fokus i miejsce czytania. Przy otwartej klawiaturze wyszukiwarka pozwala przewijać wyniki i zamknąć okno. | Nagranie na urządzeniu mobilnym |
| N07 | Q03 | Wydanie | Potwierdzić użycie tokenów oraz krojów Playfair Display, Inter i Lora. Sprawdzić pełne hasło hero, najdłuższe tytuły i etykiety, zwłaszcza przy 320 i 1024 px. Dopuszczalne zawijanie, bez nałożenia na portret ani obcięcia. | Zrzuty z załadowanymi fontami |
| N08 | Q03 | Wydanie | Dla strony głównej i „O mnie” porównać portret `sebastian-portrait.webp` przy tej samej szerokości, skali i przeglądarce. Oba motywy zachowują źródło, pozycję kadru 1∶1 od góry, jasność i kolory. Brak dodatkowego filtra, przyciemnienia i nakładki. | Porównanie obszaru obrazu oraz źródła pliku |

**Macierz prób.** Zbadać 320, 340/341, 374/375, 390, 760/761, 768, 1023/1024, 1200, 1307/1308, 1439/1440, 1919/1920 i 3440 px CSS. Przejścia przez progi można mierzyć automatycznie. Zatwierdzony zestaw ręczny obejmuje Safari na iOS lub iPadOS, Chrome na Androidzie oraz Chrome, Firefox i Safari na komputerze. Do prób czytników stosujemy VoiceOver z Safari i NVDA z Firefoxem. Zanotować wersje i rzeczywisty zakres wykonania.

## 3. Wydajność i skalowanie

| ID | PRD | Etap | Próba i warunek zaliczenia | Dowód |
|---|---|---|---|---|
| N09 | Q04 | Wydanie | Dla startu, archiwum, artykułu i Laboratorium na profilu telefonu i komputera wykonać po trzy zimne wejścia na kompilacji produkcyjnej. Zapisać wyniki każdej próby, mediany LCP i CLS oraz transfer. Porównać z poprzednim wydaniem lub utworzyć bazę. | 24 próby, profil sieci i procesora, raport CI |
| N10 | Q04 | Wydanie | Przed otwarciem Spotlight sprawdzić brak pobrania indeksu, także w danych strony. Po otwarciu ładuje się indeks bieżącego wydania. Kolejne znaki nie powodują ponownych pobrań całego indeksu. | Rejestr żądań i kontrola danych strony |
| N11 | Q04 | Kalibracja | Zmierzyć transfer po kompresji według tabeli poniżej. Każde przekroczenie powtórzyć w tych samych warunkach i wskazać zasób. Po zatwierdzeniu budżetów powtarzalne przekroczenie blokuje wydanie. | Porównanie z budżetem i decyzja o limicie |
| N12 | Q04 | Kalibracja | Zbudować katalogi z 3, 50 i 500 testowymi wpisami. Sprawdzić liczbę unikalnych opublikowanych slugów w indeksie i mapie strony, zmianę czasu budowania, rozmiaru indeksu i czasu do wyświetlenia wyników. | Tabela trzech przebiegów z opisem danych |
| N13 | Q05 | Wydanie | W kontrolowanej próbie potwierdzić odbiór pomiarów LCP, CLS i INP po interakcji. Rozróżnić typ strony, urządzenie i wersję. Nie zapisywać braku interakcji jako INP równego zero. | Próbka zanonimizowanego raportu |
| N14 | Q05 | Produkcja | Dla każdej metryki policzyć 75. percentyl osobno dla telefonów i komputerów. Cele to LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Podać okres i liczebność dla każdej grupy. Jeśli próbka jest zbyt mała, oznaczyć brak danych. | Raport z rzeczywistych wizyt |

| Transfer po kompresji | Roboczy limit |
|---|---:|
| JavaScript na wejściu wraz ze skryptami zewnętrznymi | 200 KiB |
| CSS | 50 KiB |
| Fonty na wejściu | 150 KiB |
| Główny obraz na telefonie / komputerze | 250 / 450 KiB |
| Indeks przy pierwszym otwarciu Spotlight | 150 KiB |

Wymóg 0 KiB indeksu przed otwarciem obowiązuje od początku. Wielkości katalogów N12 służą do testów wzrostu. Przy wzroście kosztu wyszukiwania najpierw sprawdzić pola i podział indeksu. Wydzielenie usługi wymaga uzasadnienia zgodnego z 03.13. Wynik laboratoryjny nie zastępuje N14.

## 4. Widoczność, bezpieczeństwo i prywatność

| ID | PRD | Etap | Próba i warunek zaliczenia | Dowód |
|---|---|---|---|---|
| N15 | Q06 | Wydanie | Bez JavaScriptu pobrać stronę główną i wpisy. Potwierdzić treść, linki, indywidualne tytuły, opisy, stały adres kanoniczny, obraz udostępniania, favicon oraz zgodność widocznego autora i dat z danymi strukturalnymi. | Wyciąg HTML i wynik walidacji |
| N16 | Q06 | Wydanie | Sprawdzić status 404 dla nieznanego slugu, publiczne adresy w RSS i mapie witryny oraz brak duplikatów eksperymentu. Podgląd nie podlega indeksowaniu. Zweryfikować konfigurację indeksowania produkcji przy publikacji. | Statusy HTTP, lista adresów i reguły indeksowania |
| N17 | Q07 | Wydanie | W T05 użyć szkicu z unikalnym znacznikiem i obrazem. Sprawdzić ich brak w publicznych plikach, danych klienta, indeksie, RSS i mapie. Adres szkicu oraz jego obrazu nie udostępnia treści. Podgląd szkicu wymaga autoryzacji. | Raport z kontroli artefaktów i odpowiedzi |
| N18 | Q07 | Wydanie | Zweryfikować MFA, ochronę gałęzi, obowiązkowe kontrole CI, zatwierdzenie autora i minimalne uprawnienia zadań. Zmiany MDX oraz importy podlegają przeglądowi. Podgląd i testy nie otrzymują sekretów produkcyjnych. | Przegląd konfiguracji bez wartości sekretów |
| N19 | Q07 | Wydanie | Sprawdzić raporty kontroli sekretów i zależności, HTTPS oraz nagłówki strony. Utrwalone sekrety usunąć i unieważnić przed wydaniem. Udokumentować rozstrzygnięcie każdego alertu. Politykę CSP sprawdzić na podglądzie, a po włączeniu potwierdzić działanie fontów, obrazów i wyszukiwarki. | Raport CI, nagłówki i wynik próby stron |
| N20 | Q07 | Wydanie | Porównać wysyłane zdarzenia i logi z ustalonym zakresem pomiarów. Brak surowych fraz Spotlight, pojedynczych klawiszy i sekretów. Przed aktywacją ustalić dostawcę, retencję i opis prywatności. | Lista pól i zredagowana próbka żądań |
| N21 | Q07 | Rozwój | Przed pierwszym agentem lub usługą AI zweryfikować odrębne uprawnienia i limit kosztów. Agent nie może wydać tekstu. Po odłączeniu integracji nadal działają publikacja przez Git, lektura i lokalny Spotlight. | Próba odmowy publikacji i wyłączenia integracji |

## 5. Niezawodność i utrzymanie

| ID | PRD | Etap | Próba i warunek zaliczenia | Dowód |
|---|---|---|---|---|
| N22 | Q08 | Wydanie | W testowej zmianie wywołać błąd walidacji wpisu. GitHub Actions wskazuje plik i powód. Produkcja pozostaje bez zmian. Po naprawie i akceptacji autora uruchamia się jedna ścieżka wydania przez Vercel. | Identyfikatory kompilacji i wdrożeń |
| N23 | Q08 | Wydanie | Powtórzyć T04 przy braku indeksu i niedostępnym obrazie. Nadal można otworzyć archiwum i przeczytać wpis. Opóźniona odpowiedź nie nadpisuje nowszej frazy. | Przebieg awarii i powrotu do działania |
| N24 | Q08 | Wydanie | Przeprowadzić T08 poza produkcją. Przywrócić poprzednie wydanie, porównać stronę główną, wpis i indeks z tą samą wersją. Usunąć przyczynę błędu w Git przed kolejnym wdrożeniem. | Numery wersji i czas przywrócenia |
| N25 | Q08 | Wydanie | Z niezależnej kopii odtworzyć repozytorium i źródłowe ilustracje w osobnym środowisku. Sprawdzić sumy kontrolne plików, zbudować serwis i otworzyć przykładowy wpis z obrazem. | Data kopii, czas odtworzenia i porównanie plików |
| N26 | Q08 | Wydanie | Sprawdzić poza produkcją drogę alarmu od potwierdzonej awarii do powiadomienia właściciela oraz potwierdzenie powrotu usługi. Skontrolować odbiór błędu aplikacji i ustawienia alertów kosztowych. | Czas wykrycia i odebrania powiadomienia |
| N27 | Q08 | Produkcja | Po każdym wdrożeniu sprawdzić przez HTTPS stronę główną, artykuł, indeks i prawidłowe 404. Monitorować czas niedostępności, awarie, koszty oraz przyczynę i czas naprawy. | Protokół wdrożenia i miesięczne zestawienie |

**Zatwierdzone cele operacyjne.** W pierwszym miesiącu przyjąć jako punkt odniesienia dostępność 99,5% w miesiącu, utratę najwyżej 24 godzin zmian w przypadku utraty źródeł (RPO) oraz przywrócenie serwisu z kopii do 4 godzin od potwierdzenia awarii (RTO). Wymaga to kopii co najmniej raz na dobę, kontroli ich powodzenia i próby odtworzenia. Są to wewnętrzne cele właściciela serwisu.

Pomiar dostępności obejmuje co minutę stronę główną i stały wpis kontrolny. Poprawna próba wymaga poprawnej odpowiedzi i oczekiwanego fragmentu treści na obu stronach. Po drugim kolejnym błędzie wysłać alert. Wskaźnik wyliczyć jako procent poprawnych prób wśród wykonanych, uwzględniając także pierwszy błąd. Osobno podać pokrycie zaplanowanych pomiarów. Przerw w monitoringu nie zaliczać jako sukcesu.

## 6. Powiązanie z PRD i decyzje do podjęcia

| Obszar | Identyfikatory | Próby PRD |
|---|---|---|
| Dostępność, wygląd i urządzenia | N01–N08 | T01, T02, T03, T04, T07 |
| Wydajność, wzrost i rzeczywiste wizyty | N09–N14 | T01, T02, T03 oraz pomiary techniczne |
| Widoczność, bezpieczeństwo i prywatność | N15–N21 | T05, T06, T07 oraz przegląd konfiguracji |
| Utrzymanie | N22–N27 | T04, T05, T08 oraz odtworzenie i monitoring |

Przed aktywacją pomiarów ustalić narzędzia, minimalną liczebność próbki N14 oraz odbiorcę alarmów. Po pierwszej kompilacji udokumentować kalibrację N11. Kolejne wyniki zapisywać w `zakrzewski-ai-odbior-nfr.csv`.

### Źródła techniczne

- [W3C · WCAG 2.2](https://www.w3.org/TR/WCAG22/) — poziomy A i AA oraz zasady oceny zgodności.
- [web.dev · Web Vitals](https://web.dev/articles/vitals) — definicje i interpretacja progów w N14.
- [GitHub · Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use) — uprawnienia zadań i poświadczenia.
- [MDN · Content Security Policy Report Only](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy-Report-Only) — obserwacja naruszeń przed wymuszaniem polityki.
