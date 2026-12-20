# Monitoring dostępności (US30)

Logika prób syntetycznych (`runSyntheticProbe`), webhooków alarmów (`deliverAlert`), raportowania błędów aplikacji (`reportApplicationError`), metryk i maszyny stanów alarmu mieszka w `scripts/monitoring/` (wspólny moduł Node, używany w CI i skrypcie ćwiczenia). Adresy webhooków: `MONITOR_ALERT_WEBHOOK_URL`, `APP_ERROR_WEBHOOK_URL`.

Konfiguracja operacyjna: `ops/monitoring.config.json`. Runbook: `ops/runbook-alarm-o-awarii.md`.

Testy automatyczne: `tests/us30-monitoring.test.ts`.
