# US26 · Weryfikacja pomiaru drugiej lektury (SEL-255)

**Data:** 2026-12-20  
**Gałąź:** `cursor/us26-telemetry-second-read-460f`  
**Narzędzie:** pierwszoplanowy beacon `POST /api/telemetry` + strukturalny log stdout (`kind: zakrz_telemetry`)  
**Retencja logów hostingu:** 12 miesięcy (sekcja 6 `/polityka-prywatnosci`)

## Walidacja i sink (N20, Q07)

- Klient wysyła wyłącznie zdarzenia przejścia przez `z.discriminatedUnion('name', …)` ze ścisłymi `props` (`.strict()`); nieznane klucze → HTTP 400.
- `releaseId` dołącza serwer: `RELEASE_ID` → `VERCEL_GIT_COMMIT_SHA` (7 znaków) → `local`.
- Produkcja: każde zdarzenie jako JSON w stdout; `GET /api/telemetry/capture` tylko gdy `TELEMETRY_CAPTURE=1` oraz środowisko nieprodukcyjne.
- `related_open`: pending w `sessionStorage` (TTL 15 s) tylko przy kliknięciu bez `defaultPrevented` i bez modyfikatorów; potwierdzenie przez `document.referrer` lub krótkotrwały handoff SPA.

## Rachunek AC26-P / AC26-B

Bez zmian: 2/4 → 50%; mianownik 0 → `brak danych`; max jedno `related_open` na viewId.

## Próbka po wzbogaceniu serwerowym

```json
{
  "kind": "zakrz_telemetry",
  "ts": "2026-12-20T06:00:00.000Z",
  "releaseId": "local",
  "name": "view_post",
  "props": {
    "pageType": "article",
    "deviceType": "desktop",
    "hasRecommendations": true,
    "articleSlug": "publikacja-alfa"
  }
}
```

## Kontrole (gałąź po scaleniu `origin/main` z US15/US25, 2026-12-20)

| Polecenie | Wynik |
| --- | --- |
| `npm run check` | OK (24 pliki Vitest, 117 testów; ESLint, TypeScript, tokeny, bezpieczeństwo) |
| `npm run build` | OK (`next build` po `build-content` z domyślnego katalogu wpisów) |
| `npm run test:release` | OK (100 testów Playwright, m.in. US26 AC26-P LCP/CLS/INP, AC26-N `preventDefault`, Spotlight `search_outcome`) |
| `npm audit --omit=dev` | OK (0 podatności) |
| `git diff origin/main -- src/features/content/generated/` | pusty |