# Kontrola zmiany (US28 · F14)

Checklist przed scaleniem do `main`. Automatyzacja w `.github/workflows/checks.yml` obejmuje `npm run check`, osobną próbę AC28-N, `npm run build`, `npm run test:release` i `npm audit --omit=dev`. Produkcję wdraża wyłącznie integracja Vercel po scaleniu — workflow GitHub Actions nie uruchamia drugiego wdrożenia.

## Bramki CI (automatyczne)

| Krok | Cel |
|---|---|
| `npm ci` | Powtarzalna instalacja z blokady |
| `npm run check` | Lint, typy, walidacja treści, tokeny, testy Vitest (w tym `change-control`) oraz `scripts/check-security.mjs` |
| `verify-ac28-negative-mdx.mjs` | AC28-N: wadliwe metadane → plik, pole/reguła, kod ≠ 0 |
| `npm run build` | Kompilacja po wygenerowaniu katalogu |
| `npm run test:release` | Playwright bez JS, nagłówki HTTP, izolacja szkicu (T05) |
| `npm audit --omit=dev` | Raport zależności runtime (N19) |

## Przegląd ręczny (AC28-P / N18)

Wykonuje właściciel repozytorium przed akceptacją PR:

1. **MFA** — potwierdź włączone uwierzytelnianie wieloskładnikowe na koncie GitHub i Vercel.
2. **Ochrona gałęzi `main`** — wymagane statusy z workflow „Kontrola projektu”, brak bezpośredniego pusha, przegląd dla zmian w MDX, zależnościach i workflow.
3. **Uprawnienia** — workflow ma `permissions: contents: read`; brak `pull_request_target` z podwyższonymi prawami.
4. **Podgląd Vercel** — otwórz deployment PR; sprawdź wersję, brak sekretów w logach i odpowiedź chronionego `/podglad` bez tokenu (401).
5. **Scalenie** — dopiero po zielonym CI i akceptacji autora; jedno wdrożenie produkcyjne z Vercel.

## Nagłówki i izolacja (AC28-B / N19)

Konfiguracja w `scripts/security-headers.mjs` i `next.config.mjs`: CSP (`script-src 'self' 'unsafe-inline'` dla flight Next.js i bootstrapu motywu; bez `unsafe-eval` i zewnętrznych originów skryptów), `upgrade-insecure-requests` na produkcji, HSTS na produkcji/Vercel, `Permissions-Policy`, `X-Frame-Options`, `noindex` poza produkcją. Testy: `tests/security-headers.spec.ts` (w tym hydracja bez naruszeń CSP), `tests/change-control.test.ts`.

Powiązania: F14, Q07, Q08, N18, N19, N22, T05.

## Rejestr zmian wizualnych

### CR-2026-12-21 · Hybrid Editorial Design i portret autora

| Pole | Wartość |
|---|---|
| Data | 21 grudnia 2026 r. |
| Źródło implementacji | PR #33, commit `23c7f5ba93d8045a90f93f2f378282df2628ffdd` na `main` |
| Zakres | Kierunek wizualny Hybrid Editorial Design oraz zamiana portretu autora |
| Makiety | `docs/makiety/hybrid-editorial/zakrzewski-ai-hybryda-podglad.html`, `zakrzewski-ai-hybryda-jasna.jpg`, `zakrzewski-ai-hybryda-ciemna.jpg` |
| Tokeny | `src/design/tokens.json` |
| Portret | `public/images/sebastian-portrait.webp`, 1200 × 1500 px, kadr 1∶1 od góry, promień 12 px |
| Niezmienniki | Strategia marki, IA, funkcje, treść, głos redakcyjny, bezpieczeństwo, prywatność i NFR pozostają w mocy. N08 wymaga identycznego portretu w obu motywach, bez filtrów CSS i nakładek. |

**Zmiana wizualna.** Playfair Display 700 składa logotyp i nagłówki. Inter 400/500/600 składa interfejs. Lora składa treść artykułu z interlinią około 1,8. Paleta jasna: tło `#FFFFFF`, tekst główny `#090C23`, tekst pomocniczy `#505462`, powierzchnia `#F4F5F8`, linia `#DFDFE5`, akcent `#123EB9`, obrys `#767676`. Paleta ciemna: tło `#000000`, tekst główny `#FAFAFA`, tekst pomocniczy `#C0C1C7`, powierzchnia `#202024`, linia `#303035`, akcent `#ACCFFF`, obrys `#6B6D75`. Kontener ma 90% i maksymalnie 1216 px. Hero dzieli się na 55% / 4% / 41%. Przyciski mają kształt pigułki. Karty strony głównej tworzą siatkę 52% + 44%.

**Odbiór dokumentacji.** Ta zmiana synchronizuje dokumentację projektu z wdrożeniem PR #33. Nie zmienia kodu aplikacji. Ponowny odbiór wizualny N07 i N08 na aktualnej palecie, krojach i portrecie pozostaje zadaniem właściciela przed decyzją o wydaniu.
