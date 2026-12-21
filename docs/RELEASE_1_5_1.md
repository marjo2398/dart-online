# PASZE DARTS 1.5.1 (28) · 21.12.2026

[APK na Dysku Google](https://drive.google.com/file/d/15YQ3LxYAi_MSg8BYKynVefZGHhmG3KOs/view?usp=drivesdk) · [Panel](https://dartlens.host749284.xce.pl/). WWW/API 1.5.1 wdrożono 21.12.2026 bez resetu. HTTPS potwierdził wersję, link APK, zgodność HTML/JS/CSS i HTTP 200 dla sync-index, profiles i dashboard. SQLite quick_check OK. Nie testowano zapisu na produkcji ani odbioru z fizycznego telefonu.

Jedna baza serwera, schema 10 bez resetu. Wersja 1.5.1 synchronizuje profile, zdjęcia, mecze i historię bez parowania. Statystyki wynikają z zapisanych rzutów. APK zachowuje lokalną kopię i kolejkę offline. Zdalne sterowanie oraz kamera nadal wymagają parowania. Panel jest publiczny. Wpisy poniżej opisują starsze wydania.

## Przepływ danych

- Po aktualizacji bez odinstalowania APK wznawia kolejkę przy otwartej aplikacji. Również dotychczasowe lokalne profile, notatki profilowe, zdjęcia i mecze mogą trafić do publicznego panelu. Usunięcie profilu z telefonu nie usuwa danych serwera. Nie używaj starego instalatora RESET.
- Co 5 sekund w aktywnym widoku klient sprawdza sync-index. Zmiany wczytuje według rewizji. Po błędzie sieci ponawia próbę. Zamknięcie aplikacji nie uruchamia usługi w tle.
- Telefon może dalej prowadzić własną grę offline. sync-game przyjmuje kolejne komendy z tego samego źródła, sprawdza graczy, ciągłość historii i wynik odtworzenia w transakcji. Powtórzenie ostatniego żądania zwraca zapisany kursor. Dane są przechowywane w istniejącym local_imports.
- Po zmianie na WWW bez zaległych rzutów telefon pobiera mecz do odczytu. Do sterowania grą serwera sparuj operatora. Kamera tylko proponuje, człowiek zatwierdza.
- Przy rozbieżnych rzutach klient zostawia obie wersje do wyjaśnienia. Przed kolejnym wpisem porównaj historię na telefonie i WWW. Nie łączy automatycznie profili po nazwie. Niedokończony ręczny import ze starszej wersji wymaga dokończenia w synchronizacji.
- Wymagane API 1.5.1 pod dotychczasowym adresem. Brak zmian schematu i kluczy urządzeń. Testy integracyjne używają lokalnego PHP i SQLite. Synchronizacja na fizycznym telefonie wymaga osobnego sprawdzenia.

SHA-256 APK `5141804958e34ad0ac2666e35a6187b9ec41d715b3e356a5b6a5d9a067136d70`.
