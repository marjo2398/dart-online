# PASZE DARTS 1.6.0 (29) · 1.01.2027

[APK ARM32 i ARM64](https://drive.google.com/file/d/1AWHOJbFiJBpj925vcBq_wyp4At-1Mc5Y/view?usp=drivesdk) · pakiet `pl.dartlens`. Certyfikat zgodny z wydaniem 1.5.1. SHA-256 APK `e77ecfa4a86c0002f5ef7b279e4130da77a60f3799280b76d6188f72290182b6`.

Flaga oznacza rozpoczynającego lega. Podświetlenie wskazuje rzucającego. Zmiana rozpoczynającego blokuje się po pierwszym rzucie, również po jego cofnięciu. Rewanż domyślnie zaczyna drugi zawodnik poprzedniego meczu. Przy numerze kolejki widać zakres lotek. Skróty uwzględniają pełne, zwykłe kolejki profilu. Ocena 501 zatrzymuje się po zostawieniu doubla lub 45 lotkach.

Dogrywkę można wybrać po 15 pełnych kolejkach obu zawodników w trybie double-out. Wskaż zwycięzcę przy tarczy. Cofnięcie samej decyzji zachowuje wszystkie lotki. W JSON `starter_results` ujemny numer lega przechowuje zwycięzcę dogrywki, dodatni wybór rozpoczynającego. Nie zmieniono schematu 10. Współpraca nowych komend `match-starter` i `leg-bull` wymaga API 1.6.0.

Telefon domyślnie wysyła zakończone mecze przy otwartej aplikacji. W trybie ręcznym synchronizację ligi uruchamia użytkownik. Tryb na bieżąco pozwala obserwować trwające spotkania. Profile mogą być udostępniane na publicznym WWW w obu trybach automatycznych. Zapis lokalny i ochrona konfliktów pozostają aktywne.

Weryfikacja lokalna obejmuje 54 testy Androida z PHP i SQLite, kompilację release, podpis v2, wyrównanie ZIP i biblioteki ARM64. WWW przeszło kontrolę TypeScript, build Vite, testy public-access, operations, formats, training, apk-download i web-client. Do odbioru pozostaje próba fizycznego telefonu. Zgłoszenie błędu historii wymaga opisu przypadku. Ostatnie potwierdzenie produkcji przed publikacją kodu to 1.5.1. Wdrażaj komplet frontendu i API z zachowaniem konfiguracji i danych, bez resetu.
