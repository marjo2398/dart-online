# Testy 1.3.7

Po `npm ci` uruchom `npm run lint` i [testy interfejsu](../e2e/README.md). Skrypt `node backendtests/apk-statistics.mjs` korzysta z wersji zależności wskazanych w katalogu Gradle sąsiedniego projektu Dart Lens. Przy niestandardowym buildzie ustaw `DART_ANDROID_CLASSES` na folder `app/tmp/kotlin-classes/release` pod katalogiem wynikowym i `DART_GRADLE_CACHE` na `caches/modules-2/files-2.1` odpowiedniego katalogu Gradle. Używaj izolowanej bazy testowej.

---

# Weryfikacja zmian1.3.0

Celowane sprawdzenia: backendtests/pairing.mjs (PIN/TTL/race/revoke/re-pair/proof/uprawnienia/limity), migration-pairing.mjs (8→9/powtórzenie/rollback), public-access.mjs, integration.mjs, web-client.mjs oraz apk-statistics.mjs (rzeczywiste skompilowane klasy Kotlin → import → PHP). Android: OnlineRepositoryTest i localplay.*, z DART_OFFLINE_SOURCE/DART_OFFLINE_PHP ustawionymi na izolowane lokalne API; build/lint release. AppOptionsTest i test restartu kolejki obejmują nowe ryzyka. Nie uruchamiamy audytu konkurencji ani całej regresji niezwiązanych modułów.

Podgląd WWW z lokalnym PHP: ustawienia/parowanie/podsumowanie, szerokość desktopu i telefonu, pamiętanie preferencji i profile z raportu. Dowody lokalne .tools/release-1.3.0-20261031/. Końcowe liczby i rzeczywisty smoke produkcji w RELEASE_1_3_0.md po ich wykonaniu. Próby sprzętowe pozostają niewykonane; instrukcja telefonu w PAIRING_SETTINGS.md.

---

# Hosting30.10.2026 — rzeczywiście wykonane

Publiczne HTTPS/API/schema8, zachowanie danych/config/klucza, blokady HTTP, zapis i role na oznaczonym meczu5 oraz render/odświeżenie starego meczu PASS. Telefonu nie testowano. Backup8 PASS (kanoniczna ścieżka i obie metody), ZIP po poprawce przetestowany rzeczywistym linuksowym ZipArchive/24 pliki/SHA. Raporty i screenshoty .tools/deploy-20261030/.

---

# Brama wspólnego wydania1.2.1

Wykonane wyniki i ograniczenia: [RELEASE_1_2_1](RELEASE_1_2_1.md). APK:33 JVM/0skip,39 przypadków kontraktu; osiem rzeczywistych meczów/obaj zawodnicy porównane z metrics1 serwera, w tym partial, remis i4 decyzje administracyjne. WWW/API i migracje przeszły testy na oddzielnych lokalnych bazach. Brak prób fizycznego telefonu i produkcji pozostaje jawny.

---

# Publiczny upgrade WWW1.2.0 — 29.10.2026

Osobne lokalne bazy, bez konfiguracji/danych produkcji. public-access.mjs9 grup, migration-public.mjs pełny v7→8/powtórzenie/wstrzyknięty rollback; apk-statistics.mjs rzeczywiste klasy APK i3 zbiory; web-client.mjs utrata ACK, pamięć/UUID, max1 odnowienie CSRF, 429 i stale401. DART_TEST_PHP wskazuje PDO SQLite; tu portable PHP8.5.12 sąsiedniego repo.

Wykonane regresje: integration19, formats13, operations12, analysis9 i migracjev3/v4/v5/v6 do8 PASS. TypeScript/Vite/składnia PHP PASS. Narzędzie spójnej kopii tools/test-backup.php6/6 PASS (SQLite3 backup i VACUUM INTO z WAL, integralność, konfiguracja/klucz, odmowa nadpisania). Bez testu skali i pełnej regresji Androida.

Android: istniejące OfflinePhpIntegrationTest i X01ContractTest2/2 bez skip;39 scenariuszy zasad w jednym teście. DART_OFFLINE_SOURCE wskazywał nowe public/api, DART_OFFLINE_PHP lokalny PHP. testReleaseUnitTest --tests pl.dartlens.localplay.OfflinePhpIntegrationTest --tests pl.dartlens.localplay.X01ContractTest. Nie przebudowano/instalowano APK. apk-statistics kompiluje tylko Java harness w repo WWW z istniejącymi klasami release, JSON i Kotlin stdlib.

Przeglądarka/lokalne API i screenshoty: [WEB_UPGRADE](WEB_UPGRADE.md). Pobrany CSV:301 pkt/6 lotek zwycięzcy, bez fikcyjnych pól/prób. Test klas APK ujawnił błędne lokalne zaliczenie przerwania jako remisu; nie deklarujemy pełnej zgodności tych liczników.

Bez telefonu/kamery/renderu APK, PHP7.4, Apache/LiteSpeed i produkcji. Reguły .htaccess i paczka zostały skontrolowane jako pliki; rzeczywiste odmowy HTTP są bramą wdrożenia. Starsze dowody poniżej są historią.

---

# APK offline / import — 29.10.2026, nowe lokalne fixture

- `backendtests/rules-contract.php`:39 wspólnych ręcznie określonych przypadków config/komend/stanu/błędów; ten sam JSON uruchamia Kotlin. Bez generowania oczekiwań z silnika i bez konfiguracji/sekretów produkcji.
- Android `OfflinePhpIntegrationTest`: wykonany, nie pominięty; rzeczywisty OnlineApi i odizolowany PHP8.5.12/SQLite na127.0.0.1. Lokalna częściowa wizyta/korekta→import→drugi klient; utrata ACK/reopen/retry, jedna gra/właściciel/statystyki; błąd ostatniego INSERT cofa całość i ponowienie działa; sumy bez fikcyjnych pól/prób, daty źródła; widz/kamera403, propozycja i decyzja operatora, wygasły dostęp/ten sam rzut, stary kontekst, konflikt profilu/archiwizacja. Nie jest to próba urządzenia ani aparatu.
- `migration-offline.mjs`: rzeczywisty kod/schema6 z2a03c9c→7, wszystkie stare wartości/ID/poświadczenia/role/oczekująca komenda zachowane, brak automatycznego admina, powtórzenie/no-op i wymuszony rollback/FK/integralność PASS. Starsze migracje v3/v4/v5 do7 również PASS; nowe additive kolumny pomijane tylko przy porównaniu starego zestawu pól.
- Regresje integration19/19, formats13 grup, operations12, analysis9 i web-client9 PASS. TypeScript/Vite oraz składnia PHP8.5 PASS. Nie powtarzano niezmienionego analysis-scale, testów sprzętu ani produkcyjnego przebiegu.
- Dowody natywnego release/SQLite i ograniczenia sprzętowe: ../dart-lens/PROJECT_STATE.md oraz docs/DEVICE_TESTS.md po stronie Androida. Wersja PHP7.4 nie była osobno uruchomiona; nowe moduły nie wymagają typu mixed ani catch bez zmiennej.

Wszystkie nowe bazy i procesy HTTP są odrębne od danych użytkownika/produkcji. Brak deploy/push/merge. Poniżej zachowane wcześniejsze wyniki etapów1–3; nie traktować ich jako nowego testu produkcyjnego.

---

# Weryfikacja WWW — etapy 1–3


## Etap 3 — 29.10.2026, nowe lokalne fixture

Definicje [METRICS v1](METRICS.md) zapisano przed obliczeniami i oczekiwaniami testów. Oczekiwania ręczne, nie generowane kodem metryk: Ala w trzech legach40/6,40/1,100/9 →180/16, AVG3=33,75 (nie średnia średnich); first-nine100/9×3=33⅓, pokrycie1/3;3 checkouty/4 jawne próby=75%,3/6 wizyt z możliwością=50%, pokrycie prób4/6. Bust Bartka za60 przy40 zużywa jedną faktyczną lotkę i daje0 pkt. Oddzielne checkouty w1/2/3 lotkach, double-in S20 przed otwarciem nie odejmuje pkt, zużywa lotkę; przekroczenie granicy9 wewnątrz sumy pozostaje nieznane.

| Kontrola | Wynik | Zakres |
|---|---|---|
| `node backendtests/analysis.mjs` | 9 grup PASS | Ręczne mianowniki/first-nine/dwa checkout %, brak vs0, pasma/double, długości1/2/3, double-in, granica9, preview/korekta/wycofanie/retry, statusy/admin/lock/reopen, gość/profil/archiwum, stary delete/new-game, konflikty scalania i alias bez zmiany uczestników, sprzęt/snapshot/filtr właściciela, CSV/JSON zgodny z filtrem/Polskie znaki/cytowanie/formuły/brak sekretów, oba DST Warszawy, keyset i nowy mecz, odmowy ról. Wymuszony błąd po zmianie aliasu cofa całość; identyczny retry zapisuje raz. Sprzeczne próby checkoutu cofają również rzut. |
| `node backendtests/migration-profiles.mjs` | PASS | Rzeczywisty schematv5 z48b55f2: gracze/mecze/wizyty/lotki/komendy/audyt/wersje/decyzje/urządzenia/szablony/sekwencje identyczne w dawnych polach; stare próby/cele/poziomy nieznane; powtórzenie no-op; błąd po dodaniu kolumn cofa całą migrację do5; integralność/FK i skorygowana częściowa wizyta zachowane. |
| `node backendtests/analysis-scale.mjs` | PASS |1200 zakończonych501 i6000 wizyt: niezależne601200pkt/10800lotek, AVG3 i first-nine167; ostatnie10:5010pkt; dwie strony1200..1181 i1180..1161, plan używa idx_games_rules_date. Lokalnie0,251s, peak30MiB PHP. To pomiar fixture laptopa, bez wniosku o wydajności hostingu. |
| Regresja API / operacji / formatów |19/19 /12 /13 grup PASS | Zmieniono wspólny schemat/adnotacje/cofanie i replay kontekstu, dlatego wykonano ukierunkowaną regresję etapów1–2, w tym kamerę, transakcje i idempotencję. Zmieniono oczekiwanie schematu6 i jawnej blokady player-delete. |
| Migracje v3/v4→v6; klient WWW | PASS;9 kontroli PASS | Zachowane starsze kontrole z porównaniem wszystkich dawnych kolumn; nowe kolumny usuwane tylko z porównania do dawnego fixture. Bez osłabiania dawnych oczekiwań. |
| TypeScript/Vite, składnia wszystkich6 modułów PHP | PASS | Bez nowych/aktualizowanych zależności. PHP8.5.12 lokalnie; osobnego wykonania na7.4 nie było. Paczka nie zawiera config.local.php ani lokalnej bazy. |
| Przepływ przeglądarki / rzeczywisty download | PASS | Gość→trwały profil z tym samym ID, preferencja double, mecz501 do1; extended180(0 prób), quick0, extended180(0 prób), quick0, extended141(1 próba)/3 lotki: AVG167. Korekta141→131: aktywny mecz, AVG163,67, dawny checkout/wygrana znikają. Quick0 i rzeczywiste D5 z celem D5/próbą:501/10, AVG150,3, first-nine163,67. Archiwum ukrywa w nowej grze, raport/historia zachowane. CSV pobrany przez UI,501/10 i oba checkout %100 oraz50 zgodne z widokiem. Zmiana nazwy zachowuje ID/mecz; preview/scalenie aliasu nie podwaja danych, widok odświeża. Okres A bez danych, B:1 mecz/10lotek/150,3/100%/50%. |

Wizualnie sprawdzono raport i tabelę porównania. Raport ma przycisk przeglądarkowego druku i arkusz izolujący sam raport, bez biblioteki PDF. Fizycznego wydruku nie wykonano. Brak nowej APK, testów Androida, telefonu i fizycznej kamery; uprawnienia/stare żądania sprawdzono w API i kodzie OnlineModels/OnlineRepository/OnlineViewModel. Nie używano bazy ani sekretów produkcji, nie wykonywano audytu całego repo i nie powtarzano zaliczonych kontroli bez nowej zmiany.
## Etap 2 — 29.10.2026, wyłącznie lokalne fixture

| Kontrola | Wynik | Zakres |
|---|---|---|
| `node backendtests/operations.mjs` | 12 grup PASS | Suma/pola/pozostało, nieosiągalne i niejednoznaczne wpisy, legalność przed bust/checkout, double-in i master, sugestie wg lotek, wcześniejsza suma z zachowaniem ID, anulowany podgląd, stara rewizja, zmiana zwycięzcy lega/seta/meczu, jawny inactive fragment, hold/break, pauza w częściowej wizycie, stare APK i kamera, osobne decyzje/statystyki, lock/reopen, odmowy uprawnień, rewanż/retry. Wymuszony błąd ledgeru po przeliczeniu korekty cofa wszystkie zmiany/archiwum, retry tego samego UUID przechodzi raz. |
| `node backendtests/migration-operations.mjs` | PASS | Rzeczywisty fixture v4 z commitu96bd061: wszystkie stare pola/tabele, remis bez automatycznego zatwierdzenia, częściowa wizyta i wycofana lotka, prawa operatora, sekwencje ID, dwie migracje, integralność/FK, wymuszony błąd po przebudowie visits cofa migrację do v4. |
| `node backendtests/migration.mjs` | PASS | v3→v5: zachowane dane, wynik bez finished_at, komendy/audyt/urządzenia, ID i statystyki, powtórzenie i rollback. |
| `node backendtests/integration.mjs` | 19/19 PASS | Regresja starego kontraktu i kamery, rewizje/deduplikacja, dwa niezależne procesy PHP, rollback i restart. Powtórzona z powodu zmiany projekcji, schematu i walidacji sum. |
| `node backendtests/formats.mjs` | 13 grup PASS | Formatowy silnik etapu1 po migracji i zmianie zapisu/cofania, również sety/decidery/bull-off. |
| `node backendtests/web-client.mjs` | 9 kontroli PASS | Ponowienie po utracie odpowiedzi, pamięć operacji, blokada drugiego zapisu, konflikt i stara odpowiedź sesji. |
| TypeScript, Vite, PHP `-l` | PASS | Bez nowych zależności; PHP8.5.12 lokalnie, składnia docelowo7.4, bez osobnego wykonania na7.4. |
| Dwie karty WWW na osobnej bazie | PASS | Mecz20 → suma z Enter/Backspace → „pozostało” z potwierdzonym zerem → podgląd/anulowanie i korekta6→8 → druga karta usuwa szkic → pojedyncza lotka → pauza, blokada drugiej karty i reload z częściową wizytą → wznowienie → sugestiaD5 przy2 lotkach → koniec → zatwierdzenie i blokada cofania w obu → uzasadnione otwarcie i odblokowanie. Osobno rewanż ze zmianą stron, Escape dialogu bez zapisu, walkower bez gry. |

Nie wykonywano testów Androida, fizycznego telefonu, aparatu ani produkcyjnej gry. To testy HTTP/SQLite i WWW. Starszy APK sprawdzono po rzeczywistym kodzie OnlineModels/OnlineRepository/OnlineViewModel i żądaniach bez nowych nagłówków. Nie deklarujemy gotowości sprzętowej. Nie powtarzano audytu repo, backupów bez zmian ani testów po zakończeniu wystarczającej kontroli.

## Zachowane dowody etapu 1 — 28.10.2026

Wszystkie bazy są nowymi fixture w katalogach tymczasowych. Testy nie czytają lokalnego ani produkcyjnego config/danych. `DART_TEST_PHP` wskazuje interpreter z PDO SQLite; domyślnie portable PHP sąsiedniego dart-lens. Na tym stanowisku PHP 8.5.12; kod zachowuje składnię PHP 7.4, lecz nie uruchamiano go na PHP 7.4.

| Kontrola | Wynik | Zakres |
|---|---|---|
| `node backendtests/integration.mjs` | 19/19 PASS | Migracja v2, dawne formaty i sumy, lotki, częściowe wizyty, korekta/undo, rewizje, deduplikacja, role, kamera z decyzją operatora, konkurencja dwóch procesów PHP, rollback ledgeru, restart |
| `node backendtests/formats.mjs` | 13 grup PASS | Legi/sety/remis, zakończenia i undo, przewaga/limit/sudden death, ostatni set, rotacje i trwały los/bull-off, wejście/wyjście i bull, szablony, walidacja zakresów, blokady starego klienta (w tym cache/status), zakres statystyk, restart i integralność SQLite |
| `node backendtests/migration.mjs` | PASS | Fixture rzeczywistego v3 z a7f7f06: wszystkie stare pola/tabele, statystyki, zakończony mecz, częściowa wizyta, nieaktywne lotki, komendy/audyt, urządzenia, sekwencja usuniętych ID; dwa przebiegi migracji; wymuszony błąd cofa zmianę schematu i przywraca FK |
| `node backendtests/web-client.mjs` | PASS, 9 kontroli | Rzeczywisty klient TS, utrata odpowiedzi, blokada drugiego zapisu, identyczny retry po reload, konflikt rewizji, błąd pamięci i stara odpowiedź 401 po nowym logowaniu |
| `npm run lint`, `npm run build`, PHP `-l` | PASS | TypeScript, Vite, składnia PHP; wynik dist bez konfiguracji i danych |
| Lokalna przeglądarka WWW | PASS | Logowanie na fixture, konfiguracja setów, zapis/ulubiony/ponowne użycie szablonu, pełny mecz setowy, undo zakończenia, odświeżenie i wznowienie; sprawdzenie tablicy |

Regresję rozszerzono z powodu zmiany silnika wyniku i schematu; nie wykonywano ponownie audytu całego projektu, backupów bez zmian ani testów Androida. Kontrakt APK sprawdzono po kodzie `OnlineModels.kt`, `OnlineScreen.kt`, `OnlineRepository.kt` i żądaniami HTTP bez nagłówka formatów. To nie jest próba telefonu.

Przed ewentualnym wdrożeniem wykonać prywatną kopię SQLite wraz z konfiguracją i kluczem urządzeń, skontrolować migrację na jej odrębnej kopii i dopiero wykonać autoryzowane wdrożenie. W tym zleceniu nie wykonano wdrożenia ani zapisu danych produkcyjnych. Fizyczne APK1.0.1, parowanie/kamera i pilot pozostają NIE WYKONANO według `../../dart-lens/docs/DEVICE_TESTS.md`.
