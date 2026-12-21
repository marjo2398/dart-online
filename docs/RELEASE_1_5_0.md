# PASZE DARTS 1.5.0 · 21.12.2026

[Panel WWW](https://dartlens.host749284.xce.pl/) · [Zwykła aktualizacja APK 1.5.0 (27)](https://drive.google.com/file/d/10JKNdYz1AVQAZS_QTn-aEzAqjoxv-Pau/view?usp=drivesdk). Dostęp do pliku zależy od uprawnień Dysku Google.

- Kod Androida `884041b`, pakiet `pl.dartlens`. Wersja standardowa zachowuje lokalną grę. Oddzielny prywatny instalator RESET na pierwszym starcie usuwa dwie bazy gry, lokalne profile, historię, niewysłane operacje, filtry i parowanie. Nie publikować go jako zwykłej aktualizacji.
- WWW/API `507df35` działa na Hostido od 21.12.2026. Przy przełączeniu usunięto poprzednią aktywną bazę, zachowano ustawienia hostingu i ciągłość numeracji. Nowy schemat 10 dodaje miniatury JPEG. Po wdrożeniu sprawdzono integralność, klucze obce, puste tabele, HTTPS, HTML, JS, CSS i ochronę danych serwera. Reset nie jest częścią migracji przy kolejnych wdrożeniach.
- Połącz urządzenia ponownie. Wspólne mecze, profile, zdjęcia i statystyki online korzystają z jednej bazy serwera. Administrator może pobrać aktywnych graczy i zdjęcia do gry offline w Synchronizacji. Konflikt nazwy lub lokalnej zmiany nie powoduje nadpisania. Nowe profile trafiają na serwer razem z udostępnianym meczem. Aktualizację istniejących profili trzeba zaznaczyć. Dopiero potwierdzenie przełącza własność gry. Kamera nadal wymaga decyzji operatora.
- W Graczach lub Statystykach wybierz porównanie dwóch zawodników. Raport pokazuje dane meczu oraz rozwijane szczegóły. Zdjęcia i dane udostępnionych profili są widoczne na publicznym panelu.
- W Ustawieniach wybierz sposób wpisywania. MISS kończy pustą kolejkę trzema pudłami, a po pojedynczych rzutach uzupełnia tylko wolne miejsca. Skróty korzystają z ostatnich 30 zwykłych wizyt gracza w meczu i kończą kolejkę od razu. Zejścia i przekroczenia pozostają rozliczane przez reguły gry. Zielony wynik ostatniej kolejki otwiera historię i korektę. Przy niedostępnym głosie Android korzysta z nagrań offline.
- Przeszło 50 testów Androida wraz z integracją PHP, testy API i kompilacja obu klientów. Sprawdzono stronę w Chromium na dwóch rozmiarach, w tym zdjęcie, porównanie, historię, raport i MISS. Na emulatorze Android 15 sprawdzono aktualizację z 1.4.0, reset i zachowanie nowego profilu po restarcie. Bez próby głosu i meczu na fizycznym telefonie.

## Odciski SHA-256

- Standardowy APK `72486a313d95b52f047ea1bd087bc742c7499ca9aa135a5bc2b66ce2df67b37a`
- Prywatny RESET `43566844b1b209a3a34a0e2ee93858e1e6600920f6cf38b2fcbf61417de39b8a`
