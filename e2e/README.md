# Testy przeglądarkowe

`npm run test:e2e` buduje WWW i uruchamia Chromium: start/nawigacja, tworzenie dwóch profili i meczu oraz trwałość ustawień. Każda próba działa na desktopie i mobilnym ekranie, z prawdziwym PHP i nową tymczasową bazą SQLite. Nie łączy się z produkcją.

Wymagania: Node.js 20+, `npm ci`, `npx playwright install chromium`, PHP z PDO SQLite. Domyślnie używany jest istniejący PHP z `../dart-lens/.tools/online-runtime/php/php.exe`; inny można wskazać przez `DART_TEST_PHP`. Na przygotowanym komputerze `PLAYWRIGHT_BROWSERS_PATH` wskazuje wspólny katalog w `Documents/Codex/Tools/playwright-browsers` (otwórz nowy terminal po instalacji).

Raport: `npx playwright show-report .tools/playwright/report`. Screenshoty startu oraz ślady nieudanych prób trafiają do `.tools/playwright/results`. Katalogi tymczasowe `dart-public-*` zawierają wyłącznie dane testowe. Testy nie zastępują odbioru fizycznego telefonu ani pełnej regresji zasad gry.
