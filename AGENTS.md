# PASZE DARTS 1.5.1 (28) · 21.12.2026

[APK na Dysku Google](https://drive.google.com/file/d/15YQ3LxYAi_MSg8BYKynVefZGHhmG3KOs/view?usp=drivesdk) · [Panel](https://dartlens.host749284.xce.pl/). WWW/API 1.5.1 wdrożono 21.12.2026 bez resetu. HTTPS potwierdził wersję, link APK, zgodność HTML/JS/CSS i HTTP 200 dla sync-index, profiles i dashboard. SQLite quick_check OK. Nie testowano zapisu na produkcji ani odbioru z fizycznego telefonu.

Jedna baza serwera, schema 10 bez resetu. Wersja 1.5.1 synchronizuje profile, zdjęcia, mecze i historię bez parowania. Statystyki wynikają z zapisanych rzutów. APK zachowuje lokalną kopię i kolejkę offline. Zdalne sterowanie oraz kamera nadal wymagają parowania. Panel jest publiczny. Wpisy poniżej opisują starsze wydania.

---

# PASZE DARTS 1.5.0 · 21.12.2026

PASZE DARTS obejmuje WWW i APK. PD WWW oznacza sam panel, PD APK samą aplikację.

[Panel](https://dartlens.host749284.xce.pl/) · [Zwykła aktualizacja APK 1.5.0 (27)](https://drive.google.com/file/d/10JKNdYz1AVQAZS_QTn-aEzAqjoxv-Pau/view?usp=drivesdk) (Dysk Google wymaga dostępu). Android `884041b`, WWW/API `507df35`, schema 10. Ustawienia, raport, porównanie graczy, zdjęcia i skróty punktacji są opisane w `docs/RELEASE_1_5_0.md`.

21 grudnia wdrożono WWW i rozpoczęto od pustej bazy. Poprzednią aktywną bazę usunięto. Nie ponawiaj resetu. Wymagane jest nowe parowanie. Wspólny wynik prowadzi serwer, lokalny mecz pozostaje na telefonie do jawnego przekazania. Wpisy poniżej opisują historię.

---

# PASZE DARTS · stan na 15.12.2026

Zacznij od [README](README.md), [stanu projektu](PROJECT_STATE.md) i [wydania 1.3.7](docs/RELEASE_1_3_7.md). Produkcja ma frontend `df8a6e7` i API `292677f`, schema 9. Obowiązują zasady ochrony danych i własności rozgrywki. Wpisy o wcześniejszych wydaniach poniżej są historyczne.

---

# Stan bieżący — kalibracja APK1.3.1/code16, 1.11.2026

Przeczytaj README.md, PROJECT_STATE.md, TASK.md i docs/RELEASE_1_3_1.md. Instrukcja edytora w dart-lens/docs/CALIBRATION.md. WWW/API1.3.0/schema9 pozostaje z wdrożenia31.10; brak zmian runtime i nowego deploy w zadaniu kalibracji. Próby telefonu i screenshot nowego APK niewykonane, hardware_verified=false. Wydanie APK/dokumentów prywatne; starsze wersje poniżej są historią. Dotychczasowe zasady ochrony danych i granice zgody pozostają w mocy.

---

# Dart Lens WWW/API

Czytaj README.md, PROJECT_STATE.md, TASK.md i docs/RELEASE_1_3_0.md; instrukcje nadrzędnego workspace również obowiązują. To istniejące React/Vite + PHP/SQLite, jeden produkt z APK. Nie przywracaj MySQL ani /dart/; etap4 anulowany.

WWW jest publiczne bez logowania, z technicznym CSRF, limitami, rewizją i idempotencją. Nie usuwaj uwierzytelniania/zakresów urządzeń ani kontroli propozycji kamer. Błędny token nie przechodzi do publicznego aktora. Archiwum importu nie daje sterowania. Telefon jest właścicielem lokalnego meczu do potwierdzonego przekazania.

Zachowuj ID, komendy/UUID/payload, konfiguracje i historię; nie kasuj zawodników z historią. Testy wykonuj na osobnej bazie, nie na produkcji. Przed Gitem sprawdź i zachowaj cudze zmiany. Bez agentów, wymiany stosu i ogólnej refaktoryzacji. Push/merge/publikacja tylko z aktualnego polecenia; deploy hostingu zawsze wymaga osobnego zlecenia. Build/JVM/HTTP nie potwierdzają telefonu ani działania nowego wydania na produkcji.
