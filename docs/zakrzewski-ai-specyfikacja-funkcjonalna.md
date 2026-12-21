# zakrzewski.ai · Specyfikacja funkcjonalna MVP

**04.2 · Wersja 0.1 zatwierdzona · 20 grudnia 2026 r.**  
Właściciel produktu — Sebastian Zakrzewski. Podstawa — zatwierdzony PRD v0.1 oraz brandbook v0.65. Identyfikatory F, E, Q i T pochodzą z PRD. Dokument określa oczekiwane zachowanie. Testów wdrożenia jeszcze nie wykonano.

## 1. Wspólne elementy strony · F01, F13

| Sytuacja | Działanie i oczekiwany efekt |
|---|---|
| Wejście na dowolną stronę | Pierwszy odnośnik klawiaturowy pozwala pominąć nawigację. Znak zakrzewski.ai w Playfair Display prowadzi do `/`; fragment `.ai` ma ten sam kolor nagłówka. Dalej występują „Artykuły”, „Laboratorium”, „O mnie” w Inter, lupa i motyw. Aktywna sekcja jest rozpoznawalna również bez koloru. |
| Mała szerokość | Obok znaku pozostają lupa, motyw i menu. Używamy menu zwijanego do 1023 px i wtedy, gdy pełne linki się nie mieszczą. Ikony mają obszar aktywny minimum 44 × 44 px. |
| Otwarcie menu | Przycisk zmienia nazwę na „Zamknij menu” i ikonę na krzyżyk. Panel przesuwa treść w dół. Tab prowadzi do pierwszego linku. Zamknięty panel jest pomijany przez Tab. |
| Zamknięcie lub nawigacja | Esc lub krzyżyk zamyka menu i przywraca fokus przycisku. Wybór linku zamyka menu i otwiera cel. Przy przejściu na pełną nawigację fokus z ukrywanego przycisku trafia do pierwszego linku. |
| Motyw | Pierwsza wizyta jest jasna. Księżyc włącza tryb ciemny, słońce jasny. Etykieta zapowiada działanie. Zapamiętać wybór lokalnie. Gdy zapis jest niedostępny, przełączanie nadal działa w bieżącym widoku. |
| Zmiana motywu lub wymiarów | Zachować frazę, filtry, aktywny element i miejsce lektury. Przy tej samej szerokości porównać portrety przed zmianą motywu i po niej. Plik, kadr, jasność i kolor są identyczne. |
| Ograniczony ruch | Reakcje pozostają dostępne bez przejść. W zwykłym trybie stosować czasy z 02.17.7. Zmiana fokusu nie czeka na animację. |

## 2. Strona główna i karty · F02, F03, E04

Na `/` kolejność na telefonie to nagłówek, imię i nazwisko, hasło „Zrozumieć AI. Zrozumieć przyszłość.”, opis, „Czytaj artykuły”, „O mnie”, portret, publikacje i stopka. Powyżej 760 px portret znajduje się obok wprowadzenia w układzie 55% / 4% / 41%. Portret ma kadr 1∶1, `object-position: center top` i promień 12 px. Pierwsza akcja prowadzi do `/artykuly`, druga do `/o-mnie`. Obie akcje są przyciskami pigułkowymi o wysokości 48 px.

**Karty.** Na starcie jedna duża karta zajmuje 52% szerokości, a dwie mniejsze karty poziome 44%, z odstępem 4%. Powyżej 760 px i do 1020 px siatka ma 48% / 49% przy odstępie 3%. Kolumna obrazu karty poziomej ma 45% na komputerze, 38% na tablecie i 34% na telefonie. Na telefonie karty układają się jedna pod drugą. Media mają promień 12 px, bez ramek i cieni. „Wszystkie artykuły →” otwiera pełne archiwum; strzałka jest ukryta przed czytnikiem (`aria-hidden`). Jeden slug występuje najwyżej raz w sekcji. Każda karta ma jeden link i jeden przystanek Tab, widoczny tytuł Playfair Display poza ilustracją, etykietę kategorii w Inter i czas lektury. Najechanie lub fokus podkreśla tytuł i lekko powiększa okładkę, o ile ruch nie jest ograniczony. Dekoracyjna ilustracja wewnątrz tego samego linku ma pusty alt. Po błędzie obrazu pozostają wymiary, czytelny tytuł i działający link.

## 3. Archiwum i filtry · F03, F04, E01, E02, E03

**Stan początkowy.** Na `/artykuly` bez filtrów wyróżnij pierwszy materiał tylko raz. Przy trzech wpisach pokaż dwie równe karty poniżej na szerokim ekranie. Po aktywacji dowolnego filtra wszystkie wyniki są równorzędne. Siatka ma jedną kolumnę do 760 px, dwie powyżej 760 i poniżej 1024 px, następnie trzy z wyjątkiem pary pod wyróżnieniem.

| Kontrolka | Wartości |
|---|---|
| Kategoria | Wszystkie, Sztuczna inteligencja (`ai`), Technologia (`technology`), Biznes (`business`). Technologia pojawia się wraz z pierwszą publikacją w kategorii. |
| Format | Wszystkie formaty, Artykuły popularnonaukowe (`explainer`), Eksperymenty (`experiment`), Analizy i aktualności (`analysis`), Poradniki i studia przypadków (`guide`), Felietony i eseje (`essay`). |

1. Na komputerze kategorie są widoczne jako zakładki. Na telefonie przyciski „Kategoria” i „Format” rozwijają po jednej liście na szerokość kolumny. Otwarcie drugiej zamyka pierwszą. Esc zamyka listę bez zmiany wyboru.
2. Wybór oznacz znakiem i tłem, zamknij listę i oddaj fokus kontrolce. Zastosuj oba warunki łącznie. Pokaż pełne etykiety, liczbę dopasowań oraz „Wyczyść filtry”. Ogłoś wynik bez przenoszenia fokusu na komunikat.
3. Zastąp bieżący adres archiwum, np. `/artykuly?kategoria=ai&format=experiment`. Wartość „Wszystkie” usuwa dany parametr. Nieznaną wartość pomiń, zachowując drugi poprawny wybór. W nowej karcie i po odświeżeniu odtwórz filtry z URL.
4. Krzyżyk usuwa tylko wskazany wybór. Jego dostępna nazwa zawiera nazwę filtra. Usunięcie ostatniego filtra przywraca wyróżnienie i adres `/artykuly`. Po zniknięciu przycisku fokus wraca do odpowiadającej kontrolki.
5. „Pokaż więcej” dopisuje kolejne unikalne wpisy w tej samej kolejności, a po ostatniej porcji znika. Po zmianie filtrów rozpocznij od pierwszej porcji. Po powrocie z artykułu odtwórz listę wystarczająco długą, by pokazać wybraną kartę w poprzednim miejscu. Wielkość porcji pozostaje do ustalenia.

## 4. Publikacja i udostępnianie · F05, F06, E04

Na `/artykuly/[slug]` czytelnik otrzymuje w HTML kategorię lub serię, czas lektury, tytuł Playfair Display, lead w Lora z interlinią 1,52 (`--z-leading-lead`) i treść w Lora z interlinią 1,8 (`--z-leading-prose`), podpis z linkiem do autora, datę, ilustrację i odnośniki. Treść pozostaje czytelna przy wyłączonym JavaScripcie. Aktualizacja zachowuje datę pierwszej publikacji i pokazuje datę zmiany.

- **Spis treści.** W długim materiale z wieloma sekcjami znajduje się pod ilustracją. Wybranie pozycji zwija listę, ustawia fragment URL i fokus na widocznym śródtytule. Bez pozycji ukryć kontrolkę.
- **Udostępnianie.** Udostępnić stały adres wpisu. Otworzyć systemowy panel tam, gdzie jest dostępny. Anulowanie kończy akcję bez błędu. W pozostałych przypadkach zaproponować „Kopiuj link”. Potwierdzić sukces dopiero po zapisie. Po odmowie pokazać pole z adresem do ręcznego skopiowania.
- **Zakończenie.** „Źródła i materiały dodatkowe” rozwijają się tylko przy dostępnych pozycjach. Następnie krótki biogram i „Czytaj także”. Pokazać do dwóch różnych publicznych wpisów z wykluczeniem bieżącego. Na telefonie ułożyć je pionowo. Bez rekomendacji ukryć sekcję.

## 5. Laboratorium · F07, F08

`/laboratorium` zbiera materiały serii ze wszystkich kategorii. Po wprowadzeniu i panoramie pokazujemy najnowszy eksperyment, jego pytanie, status, czas i link. Pozostałe materiały, w tym analizy, trafiają poniżej bez powtórzeń. Dla jednego wpisu pomijamy „Więcej z laboratorium”. Gdy są wyłącznie analizy, pokazać ich listę bez nagłówka „Najnowszy eksperyment”.

| Status redakcyjny i etap | Zachowanie |
|---|---|
| Szkic lub brak statusu | Brak publicznego wpisu i ilustracji. Próba otwarcia adresu zwraca 404. |
| Opublikowany plan | „Plan eksperymentu” i „Zobacz plan”. Widoczne pytanie, metoda, warunki prób i kryterium sukcesu. Próby A i B na telefonie występują kolejno. |
| Opublikowane wyniki | „Zobacz wyniki”. Dołączyć datę, model i wersję, narzędzia, polecenie, liczbę prób, wyniki oczekiwane i rzeczywiste, ograniczenia i wnioski. Adres pozostaje bez zmian. |

Przykład odbioru — `/artykuly/kiedy-chatbot-staje-sie-agentem` otwiera się z obu list. Po aktualizacji planu jeden wynik Spotlight i jedna pozycja RSS wskazują ten sam tekst.

## 6. Spotlight · F09, F10, E01, E02, E03

| Zdarzenie | Oczekiwane zachowanie |
|---|---|
| Lupa, Ctrl+K lub ⌘K | Zapamiętać element wywołujący i pozycję strony. Zamknąć menu. Otworzyć jedno okno dialogowe nad bieżącym widokiem, przenieść fokus do „Szukaj w publikacjach…”. Pobrać indeks przy pierwszym użyciu. |
| Puste pole | Pokazać „Proponowane lektury”. Każdy wiersz zawiera miniaturę, tytuł, kategorię lub serię i czas. Samo otwarcie lub wyczyszczenie pola nie jest błędem. |
| Wpisanie lub wklejenie | Przyciąć skrajne spacje. Dopasować bez rozróżniania wielkości liter i polskich znaków, w tym ł/l. Najpierw tytuł, potem tagi, dalej treść. Pokazać liczbę i tylko jeden wynik na slug. Przeszukiwać cały katalog publiczny niezależnie od filtrów tła. |
| Obsługa klawiaturą | Tab i Shift+Tab pozostają w otwartym dialogu. Strzałki góra i dół zmieniają aktywny wynik. Zapewnić widoczność i odczyt zaznaczenia. Enter na aktywnym wyniku otwiera wpis. Przy braku wyników Enter nie powoduje nawigacji. |
| Dotyk i przewijanie | Dotknięcie wiersza otwiera wpis. Przy klawiaturze ekranowej pozostawić pole i „Zamknij” w zasięgu. Przewijać wyniki wewnątrz panelu. |
| Wyjście | Esc lub „Zamknij” przywraca poprzedni widok, przewinięcie i fokus wywołującego. Jeśli wywołujący zniknął, użyć lupy. Wybór wyniku prowadzi do nagłówka publikacji. Samo otwarcie panelu nie zmienia adresu. |

### Komunikaty i odzyskiwanie stanu

- **E01.** „Ładowanie publikacji…” przy pierwszym pobieraniu. Użyć statycznego szkieletu tylko przy oczekiwaniu. Podczas odświeżania pozostawić poprzednią listę i „Aktualizuję listę…”. Po zmianie frazy lub zamknięciu panelu spóźniona odpowiedź nie przywraca starego widoku.
- **E02.** „Brak wyników. Spróbuj innego hasła lub sprawdź pisownię.” Zachować frazę. „Wyczyść frazę” przywraca propozycje i fokus pola. „Przejdź do archiwum” otwiera pełną listę. Po filtracji użyć „Brak publikacji dla tych filtrów” oraz „Wyczyść filtry”. W pustej sekcji pokazać „Nie ma jeszcze publikacji w tej sekcji” i link do archiwum, o ile zawiera wpisy.
- **E03.** „Nie udało się pobrać publikacji.” Pozostawić „Spróbuj ponownie” i link do archiwum. Ponowienie zachowuje frazę lub filtry. Po sukcesie usunąć błąd i ogłosić liczbę dopasowań. Zmiany ogłaszać przez status poza zajętym regionem, a błąd blokujący przez alert. Szkielety pozostają poza fokusem i odczytem.

## 7. Autor, stopka i widoki systemowe · F11, F12

| Widok | Reguła odbioru |
|---|---|
| `/o-mnie` | Portret, imię i nazwisko, obietnica autora, „Napisz do mnie”, historia, praca, SellGenius i Settia AI, motywacja i kontakt. Link do Laboratorium prowadzi do serii. „Poza technologią” pojawia się po dostarczeniu treści. |
| `/o-mnie#kontakt` | Link z biogramu lub stopki prowadzi do widocznego nagłówka kontaktu. Adres e-mail można odczytać i skopiować. Kliknięcie adresu otwiera obsługę poczty. Linki społecznościowe wymagają potwierdzonych adresów. |
| Stopka | Znak i hasło, grupy „Na stronie” oraz „W sieci”, rok i podpis autora. Na wąskim ekranie grupy mogą się ułożyć pionowo. „Wróć na górę” przywraca widok i fokus na początku strony. |
| `/polityka-prywatnosci` | Numerowane sekcje z treścią zgodną z działającymi usługami. Spis po lewej na komputerze, rozwijany na telefonie. Wybór pokazuje sekcję i przenosi fokus. |
| `/rss.xml` | Działający kanał zawiera tylko opublikowane wpisy z trwałymi linkami. Aktualizacja tekstu nie tworzy drugiej pozycji. |
| Nieznana ścieżka lub slug | Zachować żądany adres. Zwrócić HTTP 404. „Wróć na stronę główną” prowadzi do `/`, a „Przeglądaj artykuły” do `/artykuly`. Na telefonie obie akcje poprzedzają ilustrację samolotu. |

## 8. Publikacja i cofnięcie wydania · F14, Q07, Q08

1. Autor zakłada `content/posts/<slug>/index.mdx` z nazwanym eksportem `post`. Katalog wyznacza slug. Szkic i ilustracje są dostępne w podglądzie autora. Nazwa pliku grafiki szkicu nie może być dostępna przez publiczny adres.
2. Przed wydaniem sprawdzić pola z 03.5, dopuszczalne statusy, kategorię i format, autora, daty, istnienie okładki i alt, unikalność slugów oraz spójność etapu eksperymentu. Czas lektury obliczyć z gotowej treści. Błąd wskazuje plik, pole i powód. Produkcja pozostaje na ostatnim udanym wydaniu.
3. Po testach i akceptacji autora wdrożyć jedną wersję HTML, list, zasobów publicznych, RSS, mapy strony i indeksu. Sprawdzić bezpośrednio start, artykuł, działanie wyszukiwarki i odpowiedź 404. Szkic wykluczyć także z danych wysyłanych do przeglądarki.
4. Przy aktualizacji zachować slug i pierwszą datę publikacji. Data aktualizacji nie może być wcześniejsza. Wyjątkowa zmiana slugu wymaga trwałego przekierowania.
5. Po cofnięciu wydania w środowisku testowym potwierdzić, że strona, listy i indeks pochodzą z tej samej wersji. Osobno sprawdzić odtworzenie treści i ilustracji z kopii.

## 9. Obserwacja użycia · PRD §7

Odróżnić faktyczne otwarcie kolejnego wpisu z „Czytaj także” od samego kliknięcia. Do głównego wskaźnika zaliczyć najwyżej jedno przejście na mierzalną odsłonę z rekomendacjami. Zmiana motywu oraz otwarcie menu lub Spotlight nie generują kolejnej odsłony artykułu. Kliknięcie adresu e-mail liczyć osobno od potwierdzonego kontaktu. W Spotlight rejestrować wynik próby wyszukiwania bez treści frazy i bez rejestrowania klawiszy. Dostawcę oraz szczegóły pomiaru ustalić przed włączeniem analityki.

## 10. Powiązanie z próbami odbiorowymi PRD

| Próba | Wymagania | Sekcje | Dowód do zebrania |
|---|---|---|---|
| T01 | F01, F02, F13 | 1, 2 | Zrzuty obu motywów przy tej samej szerokości i stan po odświeżeniu |
| T02 | F03, F04, F07 | 3, 5 | Adres, wybrane filtry, liczba i kolejność kart po powrocie |
| T03 | F05, F06, F09, F10 | 4, 6 | „mowi” zwraca „Czy maszyna wie, co mówi?”. Zapis kolejności fokusu po Enter i Esc |
| T04 | E01, E02, E03, E04 | 2, 3, 4, 6 | Symulacja niedostępnego indeksu, zmiany frazy podczas ponowienia, braku obrazu i odmowy kopiowania |
| T05 | F14, Q07 | 8 | Trzy publiczne wpisy i szkic. Wynik kontroli publicznych plików oraz zatrzymanie błędnego wydania |
| T06 | F08, F14 | 5, 8 | Ten sam adres planu i wyników, pojedynczy wpis w RSS i Spotlight |
| T07 | F11, F12 | 7 | Działające odnośniki oraz status HTTP nieznanej strony i szkicu |
| T08 | F14, Q08 | 8 | Wersja strony i indeksu przed cofnięciem oraz po nim |

Próby czytelnika powtórzyć w obu motywach na telefonie i komputerze. Każdy wynik powinien wskazywać wersję aplikacji, urządzenie, przeglądarkę oraz sposób odtworzenia błędu. Szczegółowe progi jakości i metody pomiaru należą do 04.3.

## 11. Ustalenia i otwarte parametry

- Zatwierdzone rozwiązania dla udostępniania i Laboratorium z samymi analizami opisano w sekcjach 4 i 5.
- Wielkość porcji „Pokaż więcej” pozostaje otwarta. Przy trzech wpisach przycisk jest zbędny. Do testów użyć zbioru większego niż jedna porcja.
- Odpowiedzi AI, agenci redakcyjni, konta czytelników, zapisywanie artykułów i newsletter pozostają poza pierwszym wydaniem.
