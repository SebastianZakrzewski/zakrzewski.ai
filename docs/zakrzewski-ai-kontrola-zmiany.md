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