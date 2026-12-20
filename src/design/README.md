# zakrzewski.ai · 02.17.13 · 0.1.0

Propozycja techniczna. Plik tokens.json jest źródłem wartości w formacie projektu. Zmiany wprowadzaj w nim, a następnie odtwarzaj tokens.css i tokens.ts.

## Użycie

Załaduj tokens.css globalnie. Dołącz Playfair Display 700 i Lorę 400, 700 oraz 700 italic. Pliki fontów pozostają poza paczką. Arkusz example.css zawiera opcjonalne przykłady dla elementów wewnątrz .z-example.

```ts
import './tokens.css'
import { tokens, media, type TokenName } from './tokens'

const role: TokenName = 'accent'
const style = { color: tokens[role], backgroundColor: tokens.page }
const desktopQuery = media.desktop
```

Wartości tokens są odwołaniami CSS var(). Przeglądarka wybiera kolor z aktualnego motywu. Zastosuj data-theme="dark" na html dla ciemnego tła. Usuń ten atrybut dla jasnego. Zdjęcia w obu motywach korzystają z tego samego pliku i kadru.

## Migracja

Zachowano nazwy --z- z poprzednich arkuszy. Przy migracji zachowaj klasy komponentów i usuń z nich powielone definicje zmiennych globalnych oraz nadpisania tych zmiennych w zapytaniach medialnych. Nie usuwaj reguł układu ani stanów interakcji. Plik zakrzewski-ai-komponenty.css zawiera już starsze kopie palety i siatki. Sam zestaw tokenów nie zastępuje klas komponentów.

- Układ bazowy ma jedną kolumnę, powyżej 760 px dwie, a od 1024 px trzy. Wyjątki dla Laboratorium i dwóch kart pozostają w CSS. Wartości progów są liczbami w pikselach CSS.
- Pole provisionalType przechowuje rozmiary w rem i bezwymiarowe interlinie. Proponowana interpolacja clamp() łączy punkty 390 i 1200 px przy bazie 16 px. Nie wymuszaj bazowego rozmiaru czcionki. Sprawdź powiększenie, zawijanie i czytelność przed zatwierdzeniem.
- Używaj zmiennych czasu w przejściach. Systemowe ograniczenie ruchu oraz data-motion="off" zerują czasy. Dla efektów sterowanych skryptem uwzględnij te ustawienia osobno.
- Przy zmianie palety aktualizuj obie wersje. Nazwa skeleton opisuje tło statycznego szkieletu. Komunikaty korzystają z par info, success, warning i error oraz ich teł z końcówką -bg.

## Odtwarzanie i testy

Uruchom w katalogu paczki w Node.js 24 bez instalowania zależności.

```sh
node build.mjs
node build.mjs --check
node test.mjs
```

Kontrole obejmują kompletność palet, zależności zmiennych, zgodność wygenerowanych plików, import modułu TypeScript, rozmiary w punktach odniesienia i wybrane pary kontrastu. W projekcie docelowym wykonaj osobno kontrolę typów, próby wizualne i testy dostępności.
