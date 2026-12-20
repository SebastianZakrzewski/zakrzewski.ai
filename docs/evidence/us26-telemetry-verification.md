# US26 · Weryfikacja pomiaru drugiej lektury (SEL-255)

**Data:** 2026-12-20  
**Wersja:** gałąź `cursor/us26-telemetry-second-read-460f`  
**Narzędzie:** pierwszoplanowy beacon `POST /api/telemetry` (schema privacy-first, kompatybilne z Vercel Web Analytics / Plausible)  
**Retencja:** 12 miesięcy (opis w `/polityka-prywatnosci`, sekcja 6)

## Zdarzenia (bez cookies, bez PII, bez surowych fraz)

| Nazwa | Znaczenie |
| --- | --- |
| `view_post` | Mierzalna odsłona artykułu z sekcją „Czytaj także” (`hasRecommendations: true`) |
| `related_open` | Potwierdzone otwarcie innego wpisu z rekomendacji (≤ 1 na odsłonę źródłową) |
| `author_open` | Przejście do biogramu z artykułu |
| `contact_click` | Kliknięcie adresu e-mail (intencja, nie „potwierdzony kontakt”) |
| `search_outcome` | `select` lub `no_hits`, bez treści zapytania |
| `web_vital` | `LCP`, `CLS`, `INP` (INP po interakcji) + `pageType`, `deviceType` |

## Rachunek kontrolny AC26-P

**Given:** 4 × `view_post` z `hasRecommendations: true`, 2 × `related_open`  
**When:** `aggregateSecondReadFromEvents`  
**Then:**

- licznik = 2, mianownik = 4  
- `rate` = 0,5 → raport **50%**

## Rachunek kontrolny AC26-B

**Given:** 1 × `view_post` (z rekomendacjami) + 1 × `related_open`; brak `view_post` bez rekomendacji w mianowniku  
**Then:** licznik = 1, mianownik = 1 → **100%**

**Given:** mianownik = 0  
**Then:** `rate` = `null`, `reportLabel` = **brak danych** (nie `NaN`, nie `0%`)

Drugie potwierdzone przejście z tej samej odsłony jest odrzucane w `consumeConfirmedRelatedOpen` (test Vitest AC26-B).

## AC26-N (negatywny)

- Samo `click` na kartę „Czytaj także” bez nawigacji: brak `related_open`.  
- Zmiana motywu: brak dodatkowego `view_post` / `related_open`.  
- Spotlight: `search_outcome` bez frazy w payloadzie; brak zdarzeń klawiszy.  
- Kliknięcie `mailto`: tylko `contact_click`, brak `contact_confirmed` i brak adresu e-mail w beaconie.

## Kontrole

| Polecenie | Wynik |
| --- | --- |
| `npm ci` | OK |
| `npm run check` | OK (19 plików Vitest, łącznie 100 testów) |
| `npm run build` | OK |
| `npm run test:release` | OK (84 scenariusze Playwright + kompilacja fixture T05) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `vitest run tests/us26-second-read.test.ts` | 6 testów AC26-P / AC26-B / AC26-N |
| `playwright test tests/us26-telemetry.spec.ts` | 3 testy beacon E2E + polityka |

## Zanonimizowana próbka payloadu (test)

```json
{
  "events": [
    {
      "name": "view_post",
      "props": {
        "pageType": "article",
        "deviceType": "desktop",
        "hasRecommendations": true,
        "articleSlug": "publikacja-alfa",
        "releaseId": "local"
      }
    },
    {
      "name": "related_open",
      "props": {
        "pageType": "article",
        "deviceType": "desktop",
        "sourceSlug": "publikacja-alfa",
        "targetSlug": "publikacja-beta",
        "releaseId": "local"
      }
    }
  ]
}
```