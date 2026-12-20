export type PrivacySection = {
  id: string
  title: string
  paragraphs: string[]
}

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    id: 'sekcja-1',
    title: 'Administrator i zakres',
    paragraphs: [
      'Administratorem serwisu zakrzewski.ai jest Sebastian Zakrzewski. Niniejszy dokument opisuje zasady przetwarzania danych w wersji technicznej serwisu udostępnianej przez hosting Vercel.',
      'Serwis publikuje wyłącznie treści oznaczone jako opublikowane. Dane szkiców nie są udostępniane czytelnikom ani w plikach publicznych, ani w odpowiedziach HTTP.',
    ],
  },
  {
    id: 'sekcja-2',
    title: 'Dane techniczne i hosting',
    paragraphs: [
      'Podczas otwierania stron przeglądarka przekazuje standardowe dane techniczne, takie jak adres IP, nagłówki żądania i znaczniki czasu. Są one przetwarzane przez infrastrukturę hostingową w celu dostarczenia treści oraz zapewnienia bezpieczeństwa i stabilności.',
      'Dostawcą hostingu jest Vercel Inc. Zakres i miejsce przetwarzania zależą od konfiguracji projektu produkcyjnego przy wydaniu.',
    ],
  },
  {
    id: 'sekcja-3',
    title: 'Wybór motywu',
    paragraphs: [
      'Preferencja jasnego lub ciemnego motywu jest zapisywana lokalnie w przeglądarce (localStorage) wyłącznie w celu zapamiętania wyboru czytelnika. Nie służy do profilowania ani łączenia wizyt między urządzeniami.',
      'Możesz usunąć dane lokalne przeglądarki, aby zresetować motyw do domyślnego.',
    ],
  },
  {
    id: 'sekcja-4',
    title: 'RSS i trwałe adresy',
    paragraphs: [
      'Kanał RSS pod adresem /rss.xml zawiera wyłącznie opublikowane wpisy wraz z tytułami, opisami i trwałymi odnośnikami. Aktualizacja istniejącego wpisu nie tworzy drugiej pozycji w kanale.',
    ],
  },
  {
    id: 'sekcja-5',
    title: 'Wyszukiwarka lokalna',
    paragraphs: [
      'Wyszukiwarka Spotlight pobiera do przeglądarki indeks opublikowanych materiałów i przeszukuje go lokalnie. Treść wpisywanej frazy ani pojedyncze naciśnięcia klawiszy nie są zapisywane w pomiarach ani logach serwisu.',
      'Wysłane jest wyłącznie zbiorcze zdarzenie search_outcome z informacją, czy wybrano wynik lub czy nie było trafień, bez treści zapytania.',
    ],
  },
  {
    id: 'sekcja-6',
    title: 'Pomiary bez plików cookie',
    paragraphs: [
      'Serwis korzysta z pierwszoplanowego beacona (POST /api/telemetry). Każde zaakceptowane zdarzenie trafia do strukturalnego logu serwera (JSON w stdout hostingu) w postaci zbiorczej, bez plików cookie i bez identyfikatorów pozwalających śledzić osobę między wizytami. Identyfikator wydania (releaseId) jest dołączany wyłącznie po stronie serwera z konfiguracji środowiska.',
      'Tymczasowo, wyłącznie w danej karcie przeglądarki i w sessionStorage, zapisywany jest krótkotrwały (ok. 15 s) kontekst przejścia z sekcji „Czytaj także”, aby rozróżnić potwierdzoną nawigację od samego kliknięcia. Te dane nie trafiają do plików cookie ani do profilowania.',
      'Rejestrowane nazwy zdarzeń to m.in.: view_post, related_open (co najwyżej jedno potwierdzone przejście na odsłonę z rekomendacjami), author_open, contact_click (zamiar e-mail — bez potwierdzenia wysłania wiadomości), search_outcome (bez treści frazy) oraz web_vital (LCP, CLS, INP po interakcji) z pageType i deviceType (mobile lub desktop).',
      'Zdarzenia nie zawierają pełnych adresów URL z parametrami zapytania, surowych fraz wyszukiwania, treści wiadomości ani danych pozwalających bezpośrednio zidentyfikować czytelnika. Logi hostingu przechowujemy zbiorczo przez 12 miesięcy, po czym są usuwane lub dalej agregowane.',
    ],
  },
  {
    id: 'sekcja-7',
    title: 'Prawa i kontakt',
    paragraphs: [
      'Masz prawo poprosić o informację o przetwarzaniu danych, sprostowanie, usunięcie lub ograniczenie przetwarzania, jeśli dotyczy to przetwarzania Twoich danych osobowych. Możesz złożyć sprzeciw wobec przetwarzania oraz skorzystać ze skargi do Prezesa UODO.',
      'W sprawach prywatności skontaktuj się z autorem przez sekcję kontaktową na stronie /o-mnie#kontakt po jej udostępnieniu.',
    ],
  },
]
