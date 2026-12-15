# PASZE DARTS 1.3.7 · 15.12.2026

Pierwsze wdrożenie panelu i API na Hostido o 13:34 CET pochodzi z commitu `292677f14697e5830f91639d0af172773a0496b8`. Względem `c34ec10` zmieniono adres APK, test pobierania i dokumentację. Wydanie zachowuje publiczny panel bez logowania, role urządzeń, CSRF, UUID komend i kontrakt X01. Brak nowej migracji względem schema 9. Serwer przejmuje punktację po jawnym udostępnieniu meczu. Archiwizacja zakończonej gry nie przekazuje sterowania.

## Zmiany

- Włączono dotychczasowy lokalny interfejs PASZE DARTS. Poprawiono obsługę klawiatury, stronicowanie historii, odświeżanie po utracie sieci i zatrzymywanie nasłuchu. Spóźniona komenda głosowa po zatrzymaniu nie dopisuje wizyty.
- [Odczyty warunkowe](API.md) ograniczają transmisję. W teście HTTP odpowiedź meczu zawierała 2072 bajty danych, a ponowne odczytanie bez zmian zwróciło HTTP 304 i 0 bajtów treści. Nagłówki oraz praca serwera pozostają.
- Panel urządzenia przypisanego do meczu pobiera tylko właściwą rozgrywkę. Większe zapytania o wizyty są dzielone na partie. Build kopiuje wskazane moduły PHP i reguły dostępu. Zachowaj konfigurację lokalną, dane SQLite, sekret urządzeń i główny plik serwera zgodnie z [procedurą wdrożenia](../DEPLOY_HOSTIDO.md).

## Weryfikacja lokalna

TypeScript, build Vite 6.4.6, npm audit (0 zgłoszeń), 12 testów Chromium i pełny zestaw backendtests. Sprawdzono 39 przypadków kontraktu, 8 prób kopii zapasowych, migracje z wycofaniem po błędach oraz statystyki obu graczy po imporcie 8 scenariuszy z rzeczywistych klas Kotlin. Test skali obejmował 1200 meczów i 6000 wizyt. [Instrukcja testów](TESTING.md).

[Podpisane APK 1.3.7 (22)](https://drive.google.com/file/d/1kxv9LRwTBDnY-9yxnZnXDiWS4N4esUUS/view?usp=drivesdk) jest dostępne dla każdego z linkiem. Pobrany bez logowania plik ma SHA-256 `059346786867e0c1b545a6d66468276497350b4b0c0f26c4904ec30a0e36347b`. API zwraca ten odnośnik w `sync-capabilities`.

## Wdrożenie na Hostido · 15.12.2026, 13:34 CET

[Panel](https://dartlens.host749284.xce.pl/) oraz [API](https://dartlens.host749284.xce.pl/api/index.php?action=sync-capabilities) zwracają wersję 1.3.7. Wydanie wprowadzono bez nowej kopii zapasowej i bez migracji. Zmieniono dwa moduły PHP, HTML, JS i CSS oraz dodano licencję Barlow. Wcześniejsze zasoby pozostawiono dla otwartych kart. Konfiguracja, sekret urządzeń i reguły dostępu pozostały na miejscu.

Zweryfikowano SHA-256 wszystkich 18 plików na serwerze i 7 plików statycznych przez HTTPS. Kontrola SQLite przed i po wdrożeniu zwróciła `ok`. Testy produkcyjne obejmowały odczyt sesji, panelu i meczu, HTTP 304 oraz odnośnik w ustawieniach. Bez testowych zapisów do rozgrywek.

Paczka `www-1.3.7-292677f.zip` ma SHA-256 `e9abf34e6c22d53c976667e95e6e0afd977edd355016a4dfb989a59bcbac57f9`. Zastępuje wcześniejszą paczkę z odnośnikiem do 1.3.6.

## Aktualizacja panelu · 15.12.2026, 14:06 CET

Wdrożono frontend `df8a6e79309d42cefc223e0b392639685ca3482c`. Mecze pokazują aktywne gry i historię z filtrami. Gracze mają kartę profilu z wynikami zakończonych meczów we wszystkich formatach. Statystyki zawierają wykres ostatnich 5, 10 lub 20 meczów i bilans bez decyzji administracyjnych. Połączenia oddzielają aktywne uprawnienia od historii. Kamera i widz nadal wymagają wyboru meczu.

Zmieniono tylko HTML, JS, CSS i ilustrację WebP. Paczka `www-1.3.7-292677f.zip` opisuje stan sprzed tej aktualizacji. Bez nowej kopii zapasowej, zmian PHP, migracji i przebudowy APK. SHA-256 pliku `index.html` wynosi `03c5e90aefb7b1f1525fc802f32ddd63e88aca098fe2ad8e8c43bf02d7770bae`.

Przeszły TypeScript, Vite, 14 testów Chromium oraz zestawy web-client, analysis, public-access i pairing. Na produkcji sprawdzono 8 plików statycznych przez HTTPS i cztery podstrony w szerokościach 320, 390, 768, 1024 i 1536 px. Test produkcyjny wykonywał wyłącznie żądania GET. Parowanie i cofanie uprawnień przetestowano na lokalnej bazie SQLite.
