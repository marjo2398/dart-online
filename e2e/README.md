# Testy przeglądarkowe

`npm run test:e2e` buduje WWW i sprawdza start, profile, wpisywanie wyniku z klawiatury, ustawienia, odświeżanie po utracie sieci, zatrzymanie mikrofonu i stronicowanie historii. Chromium wykonuje 7 scenariuszy w rozmiarach 1280 × 800 i 390 × 844 na lokalnym PHP z tymczasową bazą SQLite. Test głosu symuluje odpowiedź rozpoznawania mowy. Test stronicowania symuluje kolejne strony wyników. Osobny scenariusz czterech podstron tworzy osiem meczów przez lokalne API, sprawdza wyniki, wykres, raporty i filtry oraz wykonuje parowanie i cofnięcie dostępu. Sprawdza też szerokości 320 i 820 px.

Wymagania: Node.js 20+, `npm ci`, `npx playwright install chromium`, PHP z PDO SQLite. Domyślnie używany jest istniejący PHP z `../dart-lens/.tools/online-runtime/php/php.exe`; inny można wskazać przez `DART_TEST_PHP`. Na przygotowanym komputerze `PLAYWRIGHT_BROWSERS_PATH` wskazuje wspólny katalog w `Documents/Codex/Tools/playwright-browsers` (otwórz nowy terminal po instalacji).

Raport: `npx playwright show-report .tools/playwright/report`. Zrzuty startu, meczu i czterech podstron oraz ślady nieudanych prób trafiają do `.tools/playwright/results`. Katalogi tymczasowe `dart-public-*` zawierają wyłącznie dane testowe. Testy nie zastępują odbioru fizycznego telefonu ani pełnej regresji zasad gry.
