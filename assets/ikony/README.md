# zakrzewski.ai • 02.17.6

Załaduj zakrzewski-ai-kolory.css, następnie ikony.css. Umieść sprite SVG w tym samym katalogu co strona i serwuj z tej samej domeny przez HTTP(S). Przy pracy bez serwera wstaw treść wybranego SVG bezpośrednio do HTML. W trybie ciemnym ustaw data-theme="dark" na html. Kolor dziedziczy się przez currentColor. Przy użyciu img kolor strony nie przechodzi do SVG.

```html
<button class="z-icon-button" type="button" aria-label="Otwórz wyszukiwarkę">
  <svg class="z-icon" aria-hidden="true" focusable="false"><use href="zakrzewski-ai-ikony.svg#z-search"/></svg>
</button>
```

Przykład zawiera znacznik bez obsługi zdarzeń. Przy menu aktualizuj aria-expanded i nazwę akcji. Przycisk zmiany motywu zapowiada motyw docelowy. Ikony obok tekstu mają aria-hidden="true".

- `z-moon` — Tryb ciemny
- `z-sun` — Tryb jasny
- `z-search` — Szukaj
- `z-menu` — Menu
- `z-close` — Zamknij
- `z-down` — Rozwiń
- `z-up` — Zwiń
- `z-check` — Wybrano
- `z-left` — Wstecz
- `z-right` — Dalej
- `z-external` — Link zewn.
- `z-top` — Do góry
- `z-share` — Udostępnij
- `z-copy` — Kopiuj
- `z-clock` — Czas lektury
- `z-rss` — RSS
