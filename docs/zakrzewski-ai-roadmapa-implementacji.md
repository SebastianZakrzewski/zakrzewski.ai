# zakrzewski.ai · Roadmapa implementacji

**04.10 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**

Plan obejmuje pięć sprintów do premiery. Pierwszy daje działający artykuł w chronionym podglądzie, trzeci zamyka ścieżki czytelnika, a ostatnie dwa służą odbiorowi i decyzji o wydaniu. [Plan sprintów](zakrzewski-ai-plan-sprintow.csv) zawiera bezpośrednie zależności, priorytet, przypisane próby i dowód dla każdej historii.

## 1. Kamienie milowe

| Sprint | Historie | AC | Co pokażemy Sebastianowi | Warunek zakończenia |
|---|---:|---:|---|---|
| S1 · Pierwszy artykuł | 7 | 21 | Artykuł bez JavaScriptu, szkic widoczny dla autora i dwa motywy | Walidator odrzuca błędny wpis. Szkic i obraz nie trafiają do publicznych artefaktów. Działa kontrola zmian w PR. |
| S2 · Od strony głównej do lektury | 9 | 27 | Start z trzema kartami, archiwum, artykuł, autor i lista serii | Wpisy mają wspólne adresy w katalogu, RSS i lokalnym indeksie. Działa przejście do kolejnej lektury oraz kontaktu. |
| S3 · Wyszukiwanie i Laboratorium | 9 | 27 | Powrót do filtrowanej listy, Spotlight i przejście od planu do wyników | Przejdź T01–T07 na danych testowych, w tym awarię indeksu. Potwierdź alarm w izolacji. |
| S4 · Odbiór kandydata | 5 | 15 | Finalne materiały, raport jakości, pomiary oraz próby odzyskania | Wszystkie 30 historii poprzedzających US32 mają dowody. T08 oraz odtworzenie z kopii mają odrębne protokoły. |
| S5 · Decyzja o premierze | 1 | 3 | Jedna wersja z protokołem odbioru | Sebastian zatwierdza wydanie po sprawdzeniu warunków US32. Odmowa lub brak decyzji zatrzymuje publikację. |

Liczby AC oznaczają przypisanie scenariuszy do historii. Próby wymagające późniejszego widoku można wcześniej wykonać na kontrolowanych danych lub w izolacji. Przykładowo w S1 algorytm katalogu sprawdzamy na przewidywanym wyniku, a w S2 porównujemy go z faktycznym indeksem. Jeśli pełne kryterium czeka na integrację, pozostaw je otwarte i przy kolejnym przeglądzie pokaż brakujący dowód. Do odbioru wracają również wcześniejsze historie dotknięte zmianą.

## 2. Przygotowanie i priorytety

**Przed S1.** W 04.11 potwierdź właściciela i plan prywatnego repozytorium zakrzewski.ai, wersje zależności, dostęp do hostingu i zasady ochrony. Dodaj zatwierdzone dokumenty, AGENTS.md, tokeny, ikony, podstawowy projekt i skrypty kontroli. Sprawdź czystą instalację i odizolowany podgląd. W 04.12 utwórz w Linear osiem epików i powiąż historie przez stałe identyfikatory US. Użyj kolumny „Wymaga” do ustawienia blokad. Linkuj do dokumentów w repozytorium. Przed utworzeniem zadania sprawdź, czy jego identyfikator już istnieje.

**P0** oznacza historie, które warto rozpocząć w pierwszej kolejności po spełnieniu zależności ze względu na dalsze prace, ochronę treści lub decyzję wydawniczą. **P1** obejmuje pozostałe obowiązkowe elementy MVP. Gdy P0 czeka na inną pracę, podejmij gotowe P1. Przy braku czasu przesuń termin lub zmniejsz równoległość. Usunięcie historii z MVP wymaga decyzji właściciela.

**Czas.** Sprinty wyznaczają zakres kolejnych demonstracji. Bez pomiaru dostępności autora i tempa zespołu nie przypisuję daty premiery. Po S1 zapisz czas pracy, oczekiwania na przegląd, poprawek i odbioru. Oszacuj S2 na podstawie podobnych zadań i dostępnych godzin. Przed każdym sprintem podziel zakres, jeśli nie mieści się w uzgodnionym czasie. Zachowaj identyfikatory i zależności.

## 3. Kolejność i praca równoległa

W jednym wierszu znajdują się historie bez wzajemnych zależności w [04.7](zakrzewski-ai-epiki-i-historie.md). Kolumny pokazują możliwe równoległe zadania dla maksymalnie trzech wykonawców. Jeden programista lub agent może przejść każdy wiersz od lewej do prawej. Jeśli praca jest gotowa wcześniej, wystarczy sprawdzić jej własne zależności i wspólne pliki.

| Krok | Zadanie A | Zadanie B | Zadanie C |
|---|---|---|---|
| S1.1 | US01 Walidacja wpisu | US05 Nawigacja | — |
| S1.2 | US02 Prywatny szkic | US06 Motyw i typografia | — |
| S1.3 | US03 Wspólny katalog | US28 Kontrola zmiany | — |
| S1.4 | US13 Treść w HTML | — | — |
| S2.1 | US07 Karta artykułu | US04 RSS i widoczność | US21 Lokalny indeks |
| S2.2 | US08 Strona główna | US09 Przeglądanie archiwum | US14 Nawigacja w tekście |
| S2.3 | US15 Udostępnianie | US16 Biogram i kontakt | US18 Lista serii |
| S3.1 | US10 Filtry w adresie | US22 Obsługa Spotlight | US17 Stopka, prywatność i 404 |
| S3.2 | US11 Powrót po lekturze | US19 Plan badania | US23 Brak wyniku i awaria |
| S3.3 | US12 Pusta lista i odświeżanie | US20 Aktualizacja wyników | US30 Alarm o awarii |
| S4.1 | US31 Materiały premierowe | US29 Cofnięcie i odtworzenie | — |
| S4.2 | US26 Pomiar drugiej lektury | US25 Wydajność i skala | — |
| S4.3 | US24 Dostępność i układ | — | — |
| S5.1 | US32 Decyzja o wydaniu | — | — |

### Jak ograniczyć konflikty

- **S1** — osobne gałęzie dla katalogu i interfejsu. Uzgodnij publiczny typ wpisu i funkcję adresu przed integracją. Jedna osoba odpowiada za konfigurację projektu, plik blokady i zmiany CI. Pierwszy PR sprawdza poprawne i niepoprawne metadane. Równolegle można przygotować nagłówek.
- **S2** — RSS i indeks czytają ten sam katalog. Zmiany wspólnego schematu scal najpierw, a testy obu generatorów ponów po połączeniu. Nawigację w artykule, udostępnianie i podpis autora rozwijaj w osobnych komponentach. Jedna osoba składa docelowy widok.
- **S3** — rozdziel filtry, dialog wyszukiwania i stopkę. Jeśli dwa zadania dotykają wspólnego układu lub obsługi fokusu, wydziel komponenty, a integrację wykonaj kolejno. Sprawdź na telefonie przejście z menu do Spotlight i powrót z lektury.
- **S4** — zamroź identyfikator wersji do odbioru. Testy cofania i awarii prowadź na oddzielnej kopii. Pomiar wydajności uruchom bez równoczesnego obciążenia tego samego środowiska. Weryfikuj finalną konfigurację analityki. Po zmianie skryptów pomiarowych powtórz dotknięte pomiary.
- **S5** — agent przygotowuje zestawienie dowodów, a Sebastian sprawdza podgląd i decyduje o scaleniu. Wydanie obsługuje integracja Vercel. Agent nie włącza produkcji samodzielnie.

## 4. Prace właściciela, które warto zacząć wcześniej

| Kiedy rozpocząć | Co przygotować | Najpóźniej potrzebne |
|---|---|---|
| Przed S1 | Dostępy, plan GitHub, warunki podglądu i hosting | 04.11 oraz US28 |
| S1 | Oryginalny portret `sebastian-portrait.webp`, okładki, prawa, biogram i kontakt. W obu motywach zachowaj kolory i kadr portretu zgodnie z N08. | Ocena S2 i finalny odbiór US31 |
| S1 | Trzy artykuły z PRD §3. Dla próby z kalendarzem zachowaj status planu, dopóki brak rzeczywistych wyników. | US19 i US31 |
| S2 | Dostawcy analityki i monitoringu, retencja, minimalna próbka, adresat alarmów, budżety i kopie | Polityka US17, alarm US30 i przegląd US26 |
| S3 | Dostęp do domeny, konfiguracja przekierowań, urządzenia i osoby do testów czytników | US24 i US32 |

## 5. Decyzja o wydaniu i dalsza praca

Do US32 prowadzi sześć bezpośrednich zależności. Sprawdź dostępność i układ US24, wydajność US25, pomiary US26, cofnięcie i odbudowę US29, alarmy US30 oraz zatwierdzone materiały US31. Wspólnie obejmują wszystkie wcześniejsze historie MVP. Zapisz wyniki w [rejestrze AC](zakrzewski-ai-odbior-historii.csv) i [rejestrze NFR](zakrzewski-ai-odbior-nfr.csv) według [04.8](zakrzewski-ai-kryteria-akceptacji.md) oraz [04.9](zakrzewski-ai-strategia-testow.md).

1. Zbierz 90 wcześniejszych AC, wyniki T01–T08 i dowody wymagań wydania dla aktualnej wersji. Potwierdź DNS, HTTPS, przekierowania, ochronę podglądu i plan indeksowania.
2. Oceń AC32-N na przykładowym niekompletnym protokole. Sprawdź w AC32-B gotowość pomiarów bez zakładania wyników produkcyjnych. W AC32-P zapisz decyzję właściciela. Po poprawce zachowaj wcześniejsze wyniki i powtórz zależne próby.
3. Po zgodzie i wdrożeniu sprawdź US33-P z telefonu poza kontem autora. Usterkę niespójnego indeksu US33-N przećwicz wcześniej w izolacji. Przy awarii zapisz wersję i przekaż Sebastianowi decyzję o przywróceniu ostatniego poprawnego wydania.
4. Co miesiąc oceń US33-B. Po pierwszym miesiącu wykonaj US27 i wybierz jeden temat oraz jedną ścieżkę do poprawy. Niepełne dane oznacz jako brak danych.
5. US34 przeprowadź przed aktywacją pierwszej usługi AI, nawet jeśli nastąpi to przed premierą. Wyszukiwarka MVP działa lokalnie. Podłączenie agentów redakcyjnych wymaga osobnego zakresu i decyzji.

Trzy historie poza zasadniczym odbiorem MVP mają dziewięć scenariuszy. W CSV etap wskazuje moment odpowiedzialności za historię, a [macierz testów](zakrzewski-ai-macierz-testow.csv) wskazuje terminy konkretnych prób.
