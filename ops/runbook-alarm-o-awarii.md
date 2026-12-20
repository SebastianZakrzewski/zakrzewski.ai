# Runbook · Alarm o awarii (US30 / N26)

**Powiązania:** Q08, N26, AC30-P, AC30-N, AC30-B  
**Konfiguracja:** [monitoring.config.json](./monitoring.config.json)

## Zakres pomiaru

Co **1 minutę** zewnętrzny monitor (lub harmonogram w CI poza produkcją) sprawdza:

1. **Start** — `GET /` z oczekiwanym fragmentem hasła hero (`canaryFragment` w konfiguracji).
2. **Stały wpis kontrolny poza produkcją** — `GET /artykuly/przykladowy-wpis` z fragmentem tytułu wpisu.

Poprawna próba wymaga HTTP **2xx** oraz obecności kontrolnego fragmentu **na każdej** ze stron. Brak fragmentu przy kodzie 200 traktujemy jak błąd treści.

## Maszyna stanów alarmu

| Kolejne błędne próby | Alarm o serii | Dostępność |
|---|---|---|
| 1 | Nie | Pierwszy błąd obniża wskaźnik |
| 2 | Tak — powiadomienie właściciela | Kolejny błąd w liczniku |
| Przywrócenie po alarmie | Potwierdzenie powrotu usługi | Sukces zeruje licznik serii |

Pojedynczy błąd **nie** uruchamia alarmu o serii.

## Wskaźniki

- **Dostępność** = poprawne próby ÷ **wykonane** próby (np. 8/9). Przerwa nie jest sukcesem.
- **Pokrycie** = wykonane próby ÷ **zaplanowane** (np. 9/10).

Miesięczny cel operacyjny: **99,5%** (NFR).

## Odbiorcy i błędy aplikacji

- Alarmy niedostępności (e-mail / konto w `downtimeAlertRecipient`) oraz **dostawa HTTP**: `MONITOR_ALERT_WEBHOOK_URL` — `POST` z `downtime_alert` lub `recovery` (sekretów nie commituj).
- Alerty kosztowe: `costAlertRecipient` w konfiguracji.
- Odbiór błędów aplikacji: `APP_ERROR_WEBHOOK_URL` + opis dostawcy w `appErrorReceipt` — raportuj `reportApplicationError` i potwierdź HTTP 2xx.

## Ćwiczenie poza produkcją

```bash
node scripts/drill-us30-alarm.mjs
```

Skrypt symuluje dwa kolejne błędy, alarm, przywrócenie i wpis do dziennika (bez wysyłki na zewnątrz). Wynik JSON trafia na stdout.

## Reakcja na alarm (produkcja)

1. Sprawdź status wdrożenia Vercel i ostatni `RELEASE_ID`.
2. Otwórz stronę główną i stały wpis kontrolny; porównaj z podglądem.
3. W razie wadliwego wdrożenia — instant rollback (US29), potem poprawka w Git.
4. Po przywróceniu upewnij się, że monitor wysłał **potwierdzenie powrotu** i że wpis w dzienniku ma znaczniki czasu.