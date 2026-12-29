# SPDpage • plan, wydania i zadania

Stan na 27 grudnia 2026. **To jedyny obowiązujący dokument o planach, terminach, zadaniach i wydaniach.** Zastąpił osobne pliki HANDOVER, PLAN-1.0.7, RELEASE-PROCESS, ROADMAP, TASKS i WDROZENIE-1.0.7. Zmiany planu wpisujemy tutaj, bez tworzenia kolejnych plików. [Audyt 1.0.6](AUDIT-1.0.6.md) to zapis pomiaru z jednego dnia, a nie plan.

1. [Zasady](#1-zasady)
2. [Cykl życia i droga wersji](#2-cykl-życia-i-droga-wersji)
3. [Terminy](#3-terminy)
4. [Wersja 1.0.7](#4-wersja-107)
5. [Kolejne wersje](#5-kolejne-wersje)
6. [Publikacja obrazów](#6-publikacja-obrazów)
7. [Zadania i współpraca](#7-zadania-i-współpraca)
8. [Jakość](#8-jakość)
9. [Demo i społeczność](#9-demo-i-społeczność)

## 1. Zasady

- SPDpage zbiera informacje z homelabu na jednym pulpicie i prowadzi do właściwych aplikacji. Integracje tylko czytają dane. Bez sterowania kontenerami, restartów, zarządzania aktualizacjami, reverse proxy i kopiami infrastruktury.
- Wszystko da się ustawić w przeglądarce, a pliki YAML Homepage działają dalej. Jedno ustawienie ma jedno miejsce.
- Bez obowiązkowego konta w chmurze, telemetrii, zewnętrznej bazy i dodatkowych wymaganych kontenerów.
- Sześć języków interfejsu, dokumentacja i notatki wydań po angielsku i po polsku. Listy ustawień, motywów i plików w instrukcji powstają z kodu: po ich zmianie uruchomić `node website/manual.mjs`.
- Nowej funkcji spoza planu nie zaczynamy bez zgody właściciela. On ustala priorytety i zatwierdza latest.
- Repozytorium jest publiczne. Bez prywatnych adresów, nazw maszyn, konfiguracji, haseł, tokenów i surowych logów. Przykłady używają danych zmyślonych.
- Każdy nowy commit ma autora i zatwierdzającego powiązanych z kontem `spdpcbuild-dev` (ID `334140785`), według [wymagań konta](https://github.com/spdpcbuild-dev/spdpcbuild-dev/blob/dev/PIPELINE.md). W commitach i plikach nie wymieniamy narzędzi, którymi powstały. Autorstwo commitów przejętych z Homepage zostaje.

## 2. Cykl życia i droga wersji

Wydania stabilne dzieli od 30 do 60 dni, najczęściej około półtora miesiąca. Najpierw spokojne używanie nowej wersji i zbieranie uwag, w tym czasie praca nad następną, potem co najmniej 25 dni testów.

| Etap   | Ile trwa                                                   | Kto testuje                            | Co kończy etap                             |
| ------ | ---------------------------------------------------------- | -------------------------------------- | ------------------------------------------ |
| dev    | minimum 10 dni od uruchomienia pełnej wersji u właściciela | właściciel                             | brak uwag albo wdrożone poprawki           |
| beta   | 5 dni od publikacji                                        | właściciel i chętni, publicznie        | upływ 5 dni, awans na RC jest automatyczny |
| RC     | minimum 10 dni od publikacji                               | wszyscy, publicznie, z prośbą o opinie | zgoda właściciela                          |
| latest | do następnej wersji                                        | wszyscy                                |                                            |

Od uruchomienia pełnej wersji na dev do latest mija więc co najmniej 25 dni.

- **Dev.** 10 dni liczymy od chwili, gdy cały uzgodniony zakres działa na serwerze właściciela, a nie od pierwszego commitu ani publikacji obrazu. Usterki poprawiamy w tym czasie. Wdrożenie poprawki nie zaczyna liczenia od nowa: po 10 dniach i poprawkach wersja przechodzi do bety.
- **Beta.** Publiczna od pierwszego dnia, ale bez głośnego ogłaszania. Po 5 dniach wersja sama dostaje status Release Candidate. Awans zatrzymuje tylko znana usterka blokująca, czyli taka, która psuje stronę, konfigurację lub bezpieczeństwo.
- **Release Candidate.** Publiczny obraz, wydanie na GitHubie oznaczone jako „Pre-release” oraz informacja na stronie projektu i w README z prośbą o testy i uwagi. Do RC trafiają tylko poprawki błędów.
- **Latest.** Najwcześniej po 10 dniach RC i zawsze po zgodzie właściciela. Upływ czasu sam nie wydaje wersji stabilnej. Po zatwierdzeniu RC nie zmieniać kodu, konfiguracji ani obrazu: promować dokładnie ten zatwierdzony digest do latest, bez ponownego budowania. Jeżeli w trakcie testów RC pojawi się usterka, nie zatwierdzać wadliwego kandydata; ewentualna poprawka wymaga nowego kandydata i ponownej weryfikacji przed zgodą.

Propozycja do potwierdzenia przez właściciela: poprawka zmieniająca obraz w trakcie RC daje kolejny numer (rc.2) i liczy 10 dni od nowa, bo testowany jest już inny obraz. Poprawka samej dokumentacji niczego nie przesuwa.

**Odbiór wersji w każdym kanale (dev, beta, RC, latest)**

- Niezależnie od tego, który model prowadzi lub kończy etap: model wykonujący ostatnie zmiany i zamykający wersję w danej gałęzi ma obowiązek wygenerować dla właściciela w swoim czacie skonsolidowaną listę odbiorową. Nie generować ani publikować checklisty na GitHubie. W planie pozostają wyłącznie wymagania i statusy prac.
- DEV FINISH: po ukończeniu pełnego zakresu wersji, zielonych testach, budowie, próbach startu i publikacji obrazu dev, lista całego zakresu wydania, instrukcja wdrożenia i rozpoczęcie minimum 10 dni testów od uruchomienia u właściciela.
- BETA FINISH: po przygotowaniu bety i każdej ostatniej poprawce przed zamknięciem jej zakresu model kończący betę przekazuje aktualną listę prób krok po kroku, uwzględniając poprawki i regresję. Nie zmienia to ustalonego czasu trwania bety ani warunków awansu.
- RC FINISH: model kończący przygotowanie RC przekazuje analogiczną listę końcowego odbioru i wskazuje dokładny obraz do testowania. Po zatwierdzeniu przez właściciela model zamykający RC przekazuje podsumowanie zweryfikowanych testów oraz zatwierdzonego SHA i digestu. Od tej chwili nie ma już poprawek w zatwierdzonym RC; ten sam obraz staje się wersją produkcyjną po awansie.
- Każda lista zawiera identyfikację wersji, SHA, digest, co zmieniono, ścieżki kliknięć i oczekiwane rezultaty, stan testów automatycznych, znane ograniczenia i miejsce na wynik prób właściciela. Nie oznaczać nieprzeprowadzonych prób jako zaliczonych. Po potwierdzeniu latest przekazać wynik publikacji i notatki wydania, bez ponownej listy testowej.

- Jedna wersja to jeden temat i kilka większych zmian, zamiast wielu małych wydań.
- Od uruchomienia pełnej wersji na dev nic nowego do niej nie wchodzi, tylko poprawki. Co nie jest gotowe, przechodzi do następnej.
- Poza kolejką wychodzi tylko poprawka błędu, który psuje stronę, konfigurację lub bezpieczeństwo. Bierze następny numer, a tematy przesuwają się o jeden.

## 3. Terminy

To najwcześniejsze daty. Spóźniona wersja przesuwa następne, a odstęp nie spada poniżej 30 dni.

Wszystkie daty dotyczą 2027 roku.

| Wersja | Temat                              | dev u właściciela | beta  | RC    | latest najwcześniej | Od poprzedniej |
| ------ | ---------------------------------- | ----------------- | ----- | ----- | ------------------- | -------------- |
| 1.0.7  | Wykrywanie aplikacji i diagnostyka | 13.01             | 23.01 | 28.01 | 07.02               | 43 dni         |
| 1.0.8  | MikroTik i rozszerzone kafle       | 23.02             | 05.03 | 10.03 | 20.03               | 41 dni         |
| 1.0.9  | Kreator i Portainer                | 13.04             | 23.04 | 28.04 | 08.05               | 49 dni         |
| 1.1.0  | Jeden widok, koniec klasycznego    | 08.06             | 18.06 | 23.06 | 03.07               | 56 dni         |
| 1.1.1  | Hosty i powiadomienia              | 27.07             | 06.08 | 11.08 | 21.08               | 49 dni         |
| 1.1.2  | Kopie, szukanie i motywy           | 31.08             | 10.09 | 15.09 | 25.09               | 35 dni         |
| 1.1.3  | Dom i sieć na kaflach              | 05.10             | 15.10 | 20.10 | 30.10               | 35 dni         |
| 1.2.0  | Konta domowników                   | 23.11             | 03.12 | 08.12 | 18.12               | 49 dni         |

## 4. Wersja 1.0.7

Temat: wykrywanie aplikacji z Caddy i diagnostyka. Pełna wersja trafia do właściciela najwcześniej 13 stycznia 2027 i od jej uruchomienia liczymy 10 dni.

### Część 1 • gotowa, właściciel ją testuje

Kod do commitu `f236d116`. Właściciel uruchomił tę część u siebie 26 grudnia 2026, a tego samego dnia buduje obraz z `d2a517c1`, z poprawką pustej strony domowników. To wcześniejsza próba pierwszej części, więc nie zaczyna liczenia 10 dni.

- **Powiadomienia** i **Strony dla domowników** przeniesione z edytora (ołówek) do ustawień (koło zębate). W edytorze już ich nie ma.
- Okno ustawień na komputerze można przeciągnąć za nagłówek, odczepić i przypiąć do lewej lub prawej krawędzi. Pamięta swoją stronę niezależnie od edytora.
- Pusty kontener sam tworzy brakujący katalog konfiguracji i dostaje pliki wzorcowe.
- Obraz `dev` buduje się na GitHubie po każdej zmianie kodu, po testach i próbie startu na amd64 i arm64.

Do sprawdzenia u właściciela:

- [ ] Istniejące strony dla domowników i powiadomienia działają jak przed zmianą, test powiadomienia dochodzi.
- [ ] Dodanie, zmiana i usunięcie strony dla domowników w ustawieniach.
- [ ] Odczepianie i przypinanie ustawień z obu stron, także po odświeżeniu. Edytor zachowuje swoją stronę.
- [ ] Ustawienia na telefonie: lista, wejście, powrót, zapis.
- [ ] Bez hasła edycji nie widać powiadomień ani stron dla domowników.

### Część 2 • w pracy

- [ ] **Wykrywanie aplikacji z Caddy i automatyczne zakładki** (A18). Kod na dev, otwarte potwierdzenie działania na dwóch hostach i odbiór opisany niżej.
- [ ] **Edycja zakładek z panelu zakładek** (A19). Ikona koła zębatego, komentarz z IP:port i powiadomienia o dodanych zakładkach dostępne na dev. Otwarty odbiór na komputerze i telefonie.
- [ ] **Diagnostyka** (A08): widok w ustawieniach, stan PSN i Portainera, raport bez danych prywatnych. Kod z [PR #1](https://github.com/spdpcbuild-dev/spdpage/pull/1) (`87da583c`) przeszedł testy. PR zamknięty bez scalenia, jeszcze nie na dev.
- [ ] **Kontrolka stanu na kaflu** (A08), spokojny komunikat zamiast błędu API, wiek ostatniego odczytu.
- [ ] **Podpowiedź przy adresie API widgetu** (A15, rozszerzenie z 28.12): w edytorze wszystkich widgetów wykorzystujących bazowy `url` (w tym odziedziczonych z Homepage) wyświetlić małym, czytelnym tekstem pod polem: „Jeśli wklejasz adres z przeglądarki, usuń końcowy ukośnik (/).” Zgodnie z [ogólną dokumentacją Homepage](https://gethomepage.dev/troubleshooting/#service-widget-errors) widget sam dołącza ścieżkę API. Podpowiedź nie dotyczy adresu zwykłego skrótu (`href`) ani pól wymagających pełnej, konkretnej ścieżki endpointu (np. specyficzne konfiguracje custom API); nie zmieniać automatycznie zapisanych adresów. Uwzględnić wszystkie sześć języków. Kontekst: 28.12 właściciel potwierdził przywrócenie danych Speedtest Tracker po zmianie wersji widgetu na 2 i usunięciu końcowego ukośnika. Nie ustalono osobno wpływu każdej zmiany. Odbiór: wspólna podpowiedź dla odpowiednich pól w widoku desktopowym i mobilnym, bez ingerencji w skróty i pełne adresy endpointów.
- [ ] **Bezpieczne pierwsze hasło** (A10), bez zmian dla obecnych instalacji.
- [ ] **Poprawki z używania 1.0.6 i części 1**, także na prawdziwym telefonie (A15). Zrobione 26 grudnia, na dev w commicie `d2a517c1`: pusta strona domowników odsyła po kafle do ustawień, a nie do edytora, w sześciu językach. Właściciel wdraża ją u siebie 26 grudnia 2026.
- [ ] **Odpięte okna Edytuj i Ustawienia na desktopie** (A15, rozszerzenie z 26.12): zmiana szerokości i wysokości krawędziami oraz dolnymi narożnikami jak w menu zakładek; niezależne zapamiętanie rozmiaru, pozycji i trybu okna po zamknięciu i odświeżeniu; przypinanie do lewej/prawej krawędzi pozostaje bez zmian. Dopasowanie do mniejszego ekranu bez utraty zapisanej geometrii. Na telefonie bez zmian, obecne widoki nie nadpisują ustawień desktopowych. Odbiór: oba panele na desktopie, ponowne otwarcie, przeładowanie, przypięcie i odpięcie, zmiana rozdzielczości, regresja na telefonie. Wdrożenie robocze 26.12: 22 testy komponentów zaliczone (w tym oddzielne zapamiętywanie obu okien, ponowne otwarcie i odmontowanie, dopasowanie do ekranu, brak uchwytów na telefonie i brak nadpisania geometrii). Chromium 143, lokalny build 8444849: oba okna po zmianie rozmiaru i ponownym otwarciu zachowały pozycję i rozmiar. Widok 390 × 844 bez uchwytów zmiany rozmiaru i bez zmiany zapisanej geometrii. Pozostaje odbiór na urządzeniach właściciela.
- [ ] **Ciemne i jasne wersje własnych obrazków i ikon stron** (A16), oryginał bez zmian.
- [ ] **Skrypt ze skrótem do strony na pulpity domowników** (A17), ponowne uruchomienie nie tworzy drugiego skrótu.
- [ ] **Kanały beta i RC** (A14), opisane w [publikacji obrazów](#6-publikacja-obrazów).
- [ ] **Ujednolicenie i weryfikacja tłumaczeń całego SPDpage** (A20): sprawdzić wszystkie sześć obsługiwanych języków, wszystkie strony, ustawienia, opcje i podopcje GUI, formularze, komunikaty, podpisy, podpowiedzi oraz widoczne na głównym pulpicie widgety (w tym HomeLab Backup Manager, w którym zgłoszono podpisy pozostające po angielsku przy wybranym polskim; poprawkę wdrożono w PR #5, do potwierdzenia na instalacji właściciela). Zmiana języka SPDpage musi przełączyć wszystkie teksty interfejsu i widgetów na wybrany język, również w już wyświetlonych widokach, bez osobnego ustawienia języka dla widgetu. Uzupełnić brakujące klucze tłumaczeń i usunąć teksty interfejsu zapisane na stałe; nie tłumaczyć nazw własnych, nazw nadanych przez użytkownika ani danych źródłowych. Odbiór: audyt wszystkich sześciu języków i test przełączania języka między nimi (także PL ↔ EN), bez pozostałości innego języka w elementach interfejsu i obsługiwanych widgetach. W pakiecie A20: synchronizacja języka widgetów z zapisanym językiem dashboardu, doładowanie brakującego słownika common i test HBM przy zmianie języka bez odmontowania widgetu. Własne etykiety pozostają bez zmian. Pełny audyt wszystkich widgetów i odbiór właściciela nadal otwarte.
- [ ] Zamknięcie: sześć języków, instrukcja, notatki wydania, pomiary, pełny lint i testy.

**Status wdrożenia 27.12.2026 • A15, A18, A19 i A20**

**Najnowszy pakiet na dev** • [PR #7](https://github.com/spdpcbuild-dev/spdpage/pull/7) scalony 27.12 jako [`1ca32c01`](https://github.com/spdpcbuild-dev/spdpage/commit/1ca32c01fe690130e947c1467f1b8ac933bf0bf0). [CI PR](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52141527872) i [CI dev](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52142575124): lint, 640/640 plików i 2397/2397 testów, build — sukces; próby startu AMD64 i ARM64 — sukces; publikacja `dev` i `1.0.7-dev` w GHCR — sukces, digest `sha256:3e635e7b2caab4c3a396f2c6afc65b61759763524f72779589dd3369840eee37`. Wybór motywu strony domownika zapisuje się na serwerze per strona, bez zmiany innych ustawień. Blok budowy NASTY przekazany; potwierdzenie uruchomienia PR #7 i odbiór właściciela pozostają otwarte. Bez Release i awansu kanału.

**Poprzedni pakiet na dev** • [PR #6](https://github.com/spdpcbuild-dev/spdpage/pull/6) scalony 27.12 jako [`8cefc15e`](https://github.com/spdpcbuild-dev/spdpage/commit/8cefc15ed7d4298a5d72201b19427ff0089a3558). [CI PR](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52137828402) i [CI dev](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52139062560): lint, 639/639 plików i 2393/2393 testów, build — sukces; uruchomienie na AMD64 i ARM64 oraz publikacja obu tagów `dev` i `1.0.7-dev` w GHCR — sukces, digest `sha256:a703c38ec512029e8cebb7e2d38402154a4393922164c41fd84972a82956b03a`. blok budowy NASTY przekazany, właściciel rozpoczął testy. Odbiór wizualny i funkcjonalny pozostaje otwarty. Bez awansu kanału i Release.

**Poprzedni pakiet na dev** • [PR #5](https://github.com/spdpcbuild-dev/spdpage/pull/5) scalony 27.12 jako [`705e192d`](https://github.com/spdpcbuild-dev/spdpage/commit/705e192dfc4a32cb9a24f301031c7282e3c81afa). [CI PR](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52130443078): lint, pełne testy i build — sukces. [CI dev](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52131422567): lint, 639/639 plików testowych i 2389/2389 testów, build obrazu, uruchomienie na AMD64 i ARM64, publikacja — sukces. Oba tagi `ghcr.io/spdpcbuild-dev/spdpage:dev` oraz `:1.0.7-dev` wskazują na `sha256:eba9b71bceefc4deaf980b542902519b84e66d9e676fdc23c0c6b93a82cf242a`. Poprawka synchronizacji języka widgetów/HBM zrealizowane na dev. 27.12 właściciel potwierdził lokalne zbudowanie obrazu `spdpage:dev` z commita `705e192d` i odtworzenie kontenera na NASTY. Odbiór funkcjonalny pozostaje otwarty (w szczególności wygląd na desktopie i telefonie, przełączanie języka na jego konfiguracji); nie zamykamy całego A15 ani A20. Bez GitHub Release, bez awansu do beta/RC/latest. Następny blok kodu: A08.

**Poprzedni pakiet na dev** • [PR #4](https://github.com/spdpcbuild-dev/spdpage/pull/4) scalony 27.12 jako [`ff4b18e0`](https://github.com/spdpcbuild-dev/spdpage/commit/ff4b18e07f39440c50939660674f670b46eb2997). [GitHub Actions dla PR](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52094526391) zakończył lint, testy i budowę aplikacji z wynikiem pozytywnym. [Przebieg dla dev](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52095367194) potwierdził budowę, start na AMD64 i ARM64 oraz publikację obrazu deweloperskiego w GHCR. Krok wydania pominięto zgodnie z planem.

- **A15 • wybór motywu przez domownika — implementacja zrealizowana 27.12.** W nagłówku strony domownika dostępny jest wyłącznie wybór z istniejących motywów SPDpage, bez dostępu do edycji dashboardu. Zapis po stronie serwera w `spdpage/pages.json`, dla konkretnego adresu strony, nie przeglądarki; inne urządzenia widzą wybór po odświeżeniu lub przy cyklicznym odczycie (60 s). Zmiana dotyczy tylko motywu, zachowuje osobną tapetę, kafle, kolejność i pozostałe ustawienia, również motyw głównego dashboardu. Dotychczasowy wybór administracyjny pozostaje. Dostęp do strony oznacza dostęp do zmiany jej motywu; pozostałe operacje nadal wymagają uprawnień edytora. Odbiór właściciela pozostaje otwarty.
- **A20 • poprawka zmiany języka widgetów/HBM — implementacja zrealizowana 27.12.** Synchronizacja języka z zapisanym ustawieniem, uzupełnianie brakującego lub pustego słownika common przed zmianą języka. Test z rzeczywistym i18next: wszystkie siedem podpisów HBM przełączają się EN → PL → DE → ES → FR → IT → EN → PL bez odmontowania widgetu. Własne etykiety customapi nie są tłumaczone na siłę. Pełny audyt wszystkich widgetów i odbiór HBM na instalacji właściciela pozostają otwarte.
- **A19 • poprawki zakładek z 27.12.** Włączona edycja podświetla koło zębate jak aktywny wykres. Znacznik przy ołówku zastępuje napis ściskający nazwę. Ctrl + lewy przycisk pokazuje komentarz, Ctrl + prawy kopiuje adres. Pierwsze wrażenia z wdrożenia są pozytywne.
- **A18/A19 • czytelność oczekujących aplikacji (28.12).** Na zgłoszenie właściciela wyróżniono oczekujące aplikacje do dodania i propozycje DNS: osobne sekcje na początku Automatyzacji, licznik, wyraźne obramowanie, ikonę i osobne wiersze z akcjami, dostępne także na wąskim ekranie. Proponowane widgety wyróżniono w kartach powiadomień, a już dodane aplikacje pozostają zwykłymi powiadomieniami. Pozycja Automatyzacja w menu ustawień pokazuje liczbę oczekujących aplikacji tylko przy dostępie edytora (odczyt po otwarciu, co 30 s, aktualizacja po działaniach). Bez zmian reguł Caddy, dodawania, czyszczenia i uprawnień. Testy celowane: 11/11. Do odbioru na NASTY: propozycje widoczne na wejściu, licznik znika po obsłużeniu wszystkich, niedostępne aplikacje nadal nie są dodawane, jasne i ciemne motywy oraz desktop/mobile.
- **Stan wersji.** 27.12 właściciel potwierdził uruchomienie poprzedniego pakietu (PR #4) na swoim serwerze i rozpoczęcie testów. Właściciel potwierdził także zbudowanie obrazu PR #5 i odtworzenie kontenera na NASTY; odbiór funkcjonalny PR #5 pozostaje otwarty. Wstępnie ocenił wygląd i działanie jako znacznie lepsze. Pełny odbiór na komputerze i telefonie pozostaje otwarty. Nadal otwarte są A15, A18, A19 i A20. Następny blok implementacji zaczyna się od A08; proponowany wspólny pakiet A08/A10/A16/A17, z drobnymi poprawkami A15 z odbioru i oddzielnymi testami bezpieczeństwa A10, bez zmiany numeracji i harmonogramu. Wybór motywu domownika zapisany na serwerze per strona (PR #7, CI zielone), do odbioru na urządzeniach. Bez GitHub Release, DEV FINISH i awansu do beta.


- **Publikacja dev.** [Przebieg 52090936583](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52090936583) dla `e8dd8b31` zakończył się sukcesem. Przeszły lint, 2375/2375 testów (638 plików), budowa i start na AMD64 oraz ARM64. GHCR potwierdził dla `dev` i `1.0.7-dev` ten sam digest `sha256:ca2be3ceb67ea0f4d548160aee63ee61bcf76ec0bdca14d3ab139c3dba728d0b`. Zmianę kodu wprowadzono bezpośrednio na dev bez osobnego PR. Nie utworzono GitHub Release. DEV FINISH pozostaje otwarty.
- **Testy lokalne 1.0.7-dev.** Lokalnie zakończono pomyślnie lint zmienionych plików, 2374 testy i build produkcyjny. Środowisko odmówiło utworzenia gniazda Unix, więc tę próbę pozostawiono do wykonania w CI. Próby na rzeczywistym telefonie i komputerze pozostają otwarte.
- **Caddy • dokumentacja.** Sprawdzono składnię fragmentu Compose i poleceń w instrukcjach PL i EN oraz odczyt przykładowego JSON przez `--check`. W lokalnej próbie nadpisanie treści tego samego pliku zachowało ACL. Nie potwierdzono jeszcze działania z różnymi UID na serwerze właściciela po zmianie w CaddyUI.
- **A20 • wcześniejsza diagnoza HBM (przed PR #5).** Na `e8dd8b31` porównano 1240 kluczy angielskiego pliku `common.json` z PL, DE, ES, FR i IT. Wszystkie są obecne. W teście komponentu HBM działającego z rzeczywistym mechanizmem tłumaczeń siedem podpisów zmieniło się bez odmontowania widgetu w sekwencji EN → PL → DE → FR → ES → IT → PL → EN. Serwer po zapisie ustawień również zwrócił słowniki wybranego języka. Nie odtworzono dotąd objawu właściciela na całym pulpicie. Sprawdzić typ widgetu (`hbm` lub własne mapowanie `customapi`), zapis języka, odświeżenie danych i napisy na już otwartych kaflach. Zachować własne etykiety użytkownika. Zweryfikować jakość tłumaczeń pozostałych widgetów, również teksty spoza słowników.

**Poprzedni pakiet**

[PR #3](https://github.com/spdpcbuild-dev/spdpage/pull/3) połączono z dev jako `7622b6a86a6e5891ac10bba2131f7ecf9ef0e439`. [Weryfikacja PR](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52040510103) zakończyła się powodzeniem (lint, 2367 testów, build). Lokalnie przeszło 2366 testów. Test gniazda Unix wykonano na runnerze GitHuba. Na produkcyjnym buildzie z fikcyjną konfiguracją potwierdzono zapis filtrów i progów, blokadę dostępu do ustawień, niezależność stron domowników oraz dodanie komentarza do skrótu po przywróceniu praw odczytu pliku Caddy.

[GitHub Actions dla dev](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52041530856) potwierdził uruchomienie obrazu na AMD64 i ARM64 oraz publikację w GHCR pod tagami `dev` i `1.0.7-dev`. W chwili tej publikacji oba wskazywały na `sha256:7ae1fb39b3a678fd80176344e89712103e50583ea5869288e8b53994837a86c4`. Nie utworzono GitHub Release.

- **A15.** Na dev są wspólne przełączniki z pulpitu w miejsce pól z zaznaczeniem, osobny nagłówek odpiętego edytora, jeden odnośnik pomocy widgetu i poprawione odstępy w Automatyzacji. Każda strona domowników ma własną kolejność sekcji i kafli w sekcji, nazwy, ikony, opisy usług i widoczność szczegółów. Powiązanie wykorzystuje rodzaj wpisu, ścieżkę grup i nazwę. Zmiana nazwy źródłowej lub przeniesienie do innej grupy może wymagać ponownego ustawienia wyglądu.
- **A18.** Instrukcja PL i EN dla 1.0.7-dev z 27.12.2026 opisuje wymagane prawo odczytu pliku Caddy, sprawdzenie UID/GID, ACL i test w kontenerze. Potwierdzono odmowę dostępu w GUI. Weryfikacja uprawnień po zmianie przez CaddyUI w instalacji właściciela pozostaje otwarta. Plik JSON tylko do odczytu w jednym kontenerze. Diagnostyka rozróżnia odmowę dostępu, brak pliku lub odłączony plik, limit rozmiaru, zmianę podczas odczytu i błąd formatu. Niepełny odczyt blokuje czyszczenie. Pozostaje odbiór rzeczywistych tras na dwóch hostach, w tym aktualizacja pliku przez Caddy i archiwizacja z odtworzeniem.
- **A19.** W Powiadomieniach dostępne są niezależne filtry typów dla wszystkich kanałów. Obejmują m.in. dodanie zakładki, dostępność i dodanie widgetu, zatwierdzenie DNS, archiwizację oraz błąd skanu lub zapisu. Dodano opcjonalne progi CPU i RAM (początkowo 90%) i ponawianie wysyłki tylko do kanałów z błędem. Właściciel potwierdził odbiór wiadomości Discord we wcześniejszym buildzie. Nowe filtry, rzeczywiste zdarzenia i edycja na urządzeniach czekają na odbiór.
- **Pozostały zakres.** Po odbiorze i poprawkach A15/A18/A19 pozostają diagnostyka A08, pierwsze hasło A10, ikony A16, skrót A17, automatyzacja beta i RC A14, pełny audyt sześciu języków A20 oraz regresja, pomiary i dokumentacja A03/A04. Wersja pozostaje w rozwoju. Okres testów DEV FINISH jeszcze się nie rozpoczął.

### Kolejność pozostałych bloków wdrożeniowych 1.0.7-dev

**Proponowane połączenie kolejnych prac (28.12):** A08, następnie A10/A16/A17 i zgłoszone drobne poprawki A15 w jednym spójnym pakiecie dev, o ile zakres i testy pozwalają. Jeden obraz i jeden blok wdrożeniowy na NASTY; A10 sprawdzić odrębnie pod kątem bezpieczeństwa i regresji istniejących danych. A14 oraz audyt A20 (po zamknięciu zmian GUI) pozostają osobnymi etapami; A03/A04 na końcu. Nie oznacza to rozpoczęcia ani ukończenia tych zadań.

Daty są roboczymi celami, nie deklaracją ukończenia. Rozwój zaczyna się 26 grudnia 2026; kolejne daty dotyczą 2027, jeśli nie zaznaczono grudnia. Nie zmieniamy terminów cyklu beta, RC i latest z sekcji 3. Większe zagadnienia realizujemy osobno, drobne poprawki łączymy w jeden spójny blok. Każdy blok ma jednoznaczny zakres, odpowiedzialny tor, aktualne bazowe SHA, przegląd i zielone testy przed przekazaniem; zweryfikowany kompletny blok zapisać też w głównym pliku `bloki.md` na GitHubie wraz z wersją, pełnym SHA i linkiem do CI (bez sekretów). Zasada właściciela obowiązuje wszystkie projekty SPD. Nie ma osobnej obowiązkowej instalacji u właściciela po każdym bloku.

| Kiedy | Blok | Zakres i kryterium zakończenia |
| --- | --- | --- |
| 26.12, przed wdrożeniem | Kontrola bazowa | **Kontrola wykonana.** Sprawdzono dev i otwarte PR. W przebiegu 51956274575 powiodły się testy i starty obrazu, zawiodła publikacja przy kontroli SHA. Zachowano ochronę przed publikacją starej wersji i dodano wyjaśnienie rozbieżności SHA. Późniejsze przebiegi opublikowały obraz dev. Wybrano źródło JSON tylko do odczytu i sprawdzono dane przykładowe. |
| 26–28.12 | 1. Automatyzacja aplikacji i zakładek (A18/A19) | **Kod na dev, trwa weryfikacja.** Najpierw potwierdzić dostęp do pliku po nadaniu ACL i po zmianie trasy przez CaddyUI. Przy niepełnym skanie pozostawić czyszczenie wyłączone. Zakres obu torów obejmuje odczyt Caddy, skanowanie, przypisanie grup i ikon, deduplikacja, automatyczny zapis, deprovisioning i odzyskiwanie, mobilna i desktopowa edycja, IP:port, powiadomienia i propozycje/widgety zgodnie z ustawieniami. Próby na danych testowych wykonano. Rzeczywisty odbiór wymaga połączenia z właściwym źródłem i prób z dwóch hostów. |
| 29–30.12 | 2. Diagnostyka i stany (A08) | **Następny blok kodu.** Próbne połączenie zamkniętego PR #1 (`87da583c`) z `e8dd8b31` wykazało dwa konflikty. Zachować Automatyzację w `appearance-panel.jsx`, dodać Diagnostykę, nie przywracać dawnego `docs/TASKS.md`. Przenieść zmiany przez nowy PR i sprawdzić PSN, Portainer, raport bez prywatnych danych, kontrolki stanu, czas ostatniej poprawnej odpowiedzi, komunikaty, awarię i powrót. |
| 31.12–02.01 | 3. Drobne poprawki, GUI i bezpieczeństwo (A10/A15/A16/A17) | **A15 częściowo na dev.** Sprawdzić pustą stronę domowników, niezależny układ, suwaki i okna na komputerze i telefonie. Usunąć zgłoszone usterki. Do wykonania A10 (pierwsze hasło bez regresji), A16 (jasne i ciemne ikony) i A17 (skrót na pulpit domowników bez duplikatów). |
| 03–04.01 | 4. Proces beta i RC (A14) | Zaplecze z przeglądem interfejsu: automatyczny awans bety do RC, pre-release i komunikat na stronie projektu, próby bez naruszania latest. Zweryfikować pełny proces publikacji. |
| 05–07.01 | 5. Tłumaczenia (A20) | Oba tory: po zakończeniu zmian GUI zweryfikować wszystkie sześć języków, opcje i podopcje, komunikaty, formularze i widgety (w tym HBM). |
| 08–12.01 | 6. Regresja, wydajność i przygotowanie odbioru (A03/A04) | Zaplecze i interfejs: przejść cały zakres 1.0.7, testy na desktopie i telefonie, pomiary, dokumentacja, notatki PL/EN, lint i testy, build oraz próby uruchomienia amd64/arm64 i publikacja właściwego obrazu. Usunąć regresje. Zweryfikować stan wszystkich zadań. |
| 13.01 (najwcześniej wg sekcji 3) | DEV FINISH | Cały zaakceptowany zakres gotowy, sprawdzony i połączony na dev. Jeden kompletny blok wdrożenia dla właściciela, SHA i digest obrazu, lista odbiorowa w czacie. |

Wykrywanie z Caddy to największa część tej wersji. Jeśli zostaną zadania do wykonania, przesunąć ukończenie, nie ograniczać zakresu ani testów samodzielnie. Fakt, że pojedynczy blok przeszedł CI, nie oznacza gotowości całej wersji. O ewentualnym przesunięciu A16/A17 do następnego wydania decyduje właściciel.

### Przejęcie prac — 29.12.2026 (wieczór, Claude)

Stan zapisany 28.12.2026. Przed kontynuacją pobrać aktualny `origin/dev`, sprawdzić otwarte PR i rzeczywiste wyniki GitHub Actions. Nie powtarzać zaakceptowanych prac, nie zmieniać zakresu ani kolejności wersji i nie publikować na latest/main.

**Kod wdrożony na dev (nie jest to automatycznie potwierdzenie odbioru na NASTY):**

- A15: geometria okien ustawień i edycji; motyw strony domownika zapisany na serwerze per strona (PR #7). Ostatni zweryfikowany obraz kodu PR #7: `1ca32c01fe690130e947c1467f1b8ac933bf0bf0`; 2397/2397 testów, AMD64/ARM64 i publikacja poprawne, szczegóły w statusie powyżej.
- A18/A19: wykrywanie Caddy (plik JSON tylko do odczytu), dodawanie i edycja zakładek, grupy, widgety, powiadomienia i mechanizmy czyszczenia/odzyskiwania. Usunięcie propozycji nowych DNS oraz nowy układ i suwak są **wymaganiami oczekującymi**, nie wdrożonym kodem. Sprawdzić na obu hostach; nie włączać czyszczenia przy niepełnym skanie.
- A20: poprawiona zmiana języka widgetów/HBM w sześciu językach, do pełnego audytu.

**Bieżąca poprawka / otwarte zgłoszenia:**

- [PR #8](https://github.com/spdpcbuild-dev/spdpage/pull/8), commit `4b0363863749afc405090dbc937ac5dd43098b63`: A18/A19, wyróżnienie oczekujących aplikacji. Bursztynowe sekcje z licznikami na początku Automatyzacji, licznik oczekujących przy pozycji menu (tylko dla odblokowanego edytora), rozróżnienie propozycji DNS i widgetów od już dodanych aplikacji; bez zmiany reguł automatyzacji. Lint zmienionych plików i 11/11 testów celowanych zaliczone. [CI PR](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52338013822) w toku w chwili tego zapisu; do scalenia wyłącznie po zielonym CI, następnie zweryfikować publikację i odbiór. Jeśli PR został już scalony po tej notatce, nie dublować kodu.
- A19: **niezależny tryb edycji zakładek — aktualne wymaganie właściciela z wieczora 28.12.** Zastąpić koło zębate małym suwakiem włącz/wyłącz, spójnym z SPDpage (aria-label, role=switch, klawiatura), nie ikoną ołówka/listy. Dotyczy wszystkich możliwych wariantów zakładek: menu rozwijane/scrollowalne, okno pływające/przypięte, grupy/listy na pulpicie i klasyczne zakładki pod widgetami i usługami, desktop/mobile. W klasycznym widoku jeden suwak nad strefą zakładek. Po aktywacji zielony napis „Włączono tryb edycji zakładek”, mały, czytelny i stale widoczny; po dezaktywacji czerwony „Wyłączono tryb edycji zakładek”, widoczny przez około 5 sekund, następnie wygasa i zostaje sam suwak. Ta sama wielkość tekstu we wszystkich wariantach, dopasować układ zawijania/scrollu bez obcięcia i rozjechania. Anulować poprzedni timer przy ponownym włączeniu, nie pokazywać komunikatu wyłączenia przy pierwszym otwarciu nieaktywnego panelu. Suwak uruchamia wyłącznie edycję zakładek w danej strefie, nigdy edycję całej strony. Indywidualne ołówki obok zakładek (także automatycznie wykrytych) widoczne wyłącznie podczas aktywnego trybu; każda zakładka edytowalna osobno, w tym nazwa, skrót, ikona, URL, grupa, komentarz z IP:port, możliwość przesuwania i zmiany kolejności zakładek bez ruszania widgetów/usług. Po wyłączeniu ołówki/uchwyty znikają. Zachować uprawnienia, komentarze Ctrl, kopiowanie i długie przytrzymanie mobilne oraz wszystkie istniejące funkcje. Sprawdzone źródła dev: `src/spdpage/components/bookmark-controls.jsx` (BookmarkGear/useBookmarkEditing/BookmarkTools), `src/components/bookmarks/list.jsx`, `group.jsx`, `item.jsx`, `src/pages/index.jsx` (klasyczny widok grup), `src/spdpage/editor-context.jsx` (openBookmark wywołuje setEditing(true)). Rozdzielić otwieranie formularza i lokalny stan zakładek od globalnego edytora, także nawigację powrotną i akcje z powiadomień. Nie wyłączać globalnej edycji, jeśli wcześniej włączona świadomie osobnym przyciskiem; nie pokazywać uchwytów usług/widgetów ani nie zmieniać ich kolejności przez suwak zakładek. Teksty we wszystkich sześciu językach, kontrast motywów i mobilne dopasowanie. Odbiór każdego wariantu wyświetlania na desktop/mobile, zielony i czerwony status, 5 sekund, formularz, zapis, komentarz, przenoszenie, powrót bez uruchomienia globalnej edycji; regresja globalnego edytora. To ustalenie zastępuje wcześniejszą propozycję ikony, pomarańczowego napisu i braku indywidualnych ołówków. **Do wdrożenia w 1.0.7-dev dopiero po komendzie właściciela „wdroż SPDpage”; obecnie tylko dokumentacja.**
- A18/A19: **uporządkowanie Automatyzacji i usunięcie propozycji nazw DNS — wymaganie wieczorne 28.12.** SPDpage jest odbiorcą stanu Caddy/CaddyUI tylko do odczytu. Ma wykrywać istniejące nowe nazwy DNS i tworzyć zakładki z rzeczywistym FQDN/URL oraz domyślną nazwą/skrótem aplikacji (użytkownik może zmieniać etykietę i istniejące właściwości zakładki). Nie wymyślać i nie proponować nowych domen/aliasów ani ich rejestracji w Caddy/CaddyUI. Usunąć funkcję sugerowania nazw DNS z UI, reguł/API i powiadomień/liczników, bez usuwania istniejących tras DNS i bez zmiany/uprawnień CaddyUI. Historyczne propozycje DNS nie mogą blokować automatyzacji ani pojawiać się jako zaległe zadania; zachować dane już dodanych zakładek i ręczne zmiany. Przykład użytkownika: nie sugerować nowej domeny Kokpitu. Wymaganie zastępuje wcześniejszy kierunek proponowania DNS (w tym PR #8); historia wcześniejszych testów pozostaje historyczna.
- A18/A19: **Ustawienia → Automatyzacja**: rozdzielić ogólne parametry automatyzacji (harmonogram, suwaki, reguły itp.) od list propozycji. W menu umieścić osobną pozycję otwierającą JEDNO dodatkowe okno „Propozycje zakładek i widgetów” z licznikiem oczekujących. Nie mieszać list z formularzem ustawień. Na desktopie otwierać dodatkowe niezależne pływające okno niezależnie od trybu panelu rodzica (zakotwiczony lewo/prawo lub pływający na środku). Początkowa geometria dostosowana do przestrzeni ekranu, nie za mała; okno ma uchwyty zmiany szerokości/wysokości i zapamiętuje własny rozmiar i pozycję po zamknięciu, ponownym otwarciu i odświeżeniu; nie nadpisywać geometrii ustawień. Symetryczny układ 50/50 z pionowym separatorem: **zakładki po lewej, widgety po prawej**, z **jednym wspólnym pionowym paskiem przewijania zawartości całego okna**, wysokość zawartości wyznacza dłuższa lista. Bez osobnego scrolla w każdej kolumnie i bez paska obok separatora; separator ma być czysty. **Zachować dotychczasowe pomarańczowe/bursztynowe wyróżnienie sugerowanych zakładek i zastosować je spójnie także do sugerowanych widgetów** (obramowanie, akcent i licznik zgodnie z istniejącym wyglądem, kontrast motywów). Nie zmieniać na nową stylistykę. Spójne przyciski Wstecz/Zapisz/akceptuj/odrzuć według istniejącej konwencji działania (nie dodawać fikcyjnego zapisu). Na telefonie widok responsywny, bez poziomego overflow (dwie sekcje jedna pod drugą lub czytelne zakładki); nie nadpisywać geometrii desktopowej. Liczniki i statusy propozycji aktualne, istniejące reguły automatycznego dodawania/deduplikacji, grupy Discovered, widgety opcjonalne i zmiana grupy pozostają. Sprawdzić przepływy z menu/okna, zapis, propozycje, pustą listę, dużo danych, odtworzenie rozmiaru, autoryzację, języki i motywy; brak propozycji DNS i brak zmian w Caddy. **Do wdrożenia w 1.0.7-dev dopiero po komendzie „wdroż SPDpage”; obecnie tylko dokumentacja.**
- A15: zgłoszone przeniesienie elementu z nagłówka na sam dół strony domownika. 28.12.2026 właściciel potwierdził: chodzi o wybór motywu, na dole strony domownika w miejscu odpowiadającym ustawieniom (kołu zębatemu) strony głównej. Zmiana włączona do bieżącego pakietu. Zachować zapis per strona, brak dostępu do ogólnej edycji oraz tapetę. To nie jest poprawka zakończona.
- Odbiór właściciela: motywy domowników na różnych urządzeniach; A18/A19 na NASTY i PI-NODE (CaddyUI, propozycje, widgety, brak duplikatów, czyszczenie i odzyskiwanie); przełączanie języka HBM.

**Pozostały kod do wdrożenia w 1.0.7-dev:**

1. A08: odzyskać rozwiązanie z zamkniętego PR #1 w nowym PR, rozwiązać dwa opisane konflikty bez usuwania Automatyzacji/Notatek i bez przywracania `docs/TASKS.md`; diagnostyka PSN i Portainera, raport bez danych prywatnych, status i wiek ostatniej udanej odpowiedzi, awaria/powrót.
2. A10: bezpieczne pierwsze hasło bez regresji działających instalacji; osobne testy bezpieczeństwa.
3. A16: jasne/ciemne warianty własnych ikon, zachować oryginał. A17: skrypt tworzenia skrótów do stron domowników bez duplikatów. A15: drobne zgłoszenia po potwierdzeniu zakresu; A19: niezależna edycja zakładek z suwakiem i komunikatami. Zalecany jeden wspólny pakiet A08/A10/A16/A17 + uzgodnione A15/A19, jeden blok wdrożeniowy.
4. A14: automatyczny awans beta → RC po pięciu dniach bez blokera, pre-release i komunikat; nie promować realnego latest w testach.
5. A20: pełny audyt wszystkich sześciu języków po zamknięciu zmian GUI.
6. A03/A04: pełna regresja, wydajność, bezpieczeństwo, dokumentacja PL/EN i testy wydania; DEV FINISH najwcześniej 13.01.2027, bez automatycznego awansu na beta.

**Wdrożenie i handoff:** każdorazowo zapisać dokładny SHA, PR, rzeczywiste wyniki CI i odbiór w tym dokumencie, rozdzielając stan kodu od instalacji na urządzeniach. Za każdym razem dostarczyć jeden gotowy blok budowy **i automatycznego odtworzenia** właściwej usługi na NASTY, z istniejącego manifestu, bez kliknięć w Portainerze, zachowując konfigurację i poprzedni obraz do wycofania (sekcja 6). Nie używać redagowanych projekcji manifestów z repozytorium dokumentacji jako plików wdrożeniowych.

**Decyzja właściciela, wieczór 28.12.2026:** na komendę „wdroż SPDpage” kontynuować aż do zamknięcia całego pozostającego uzgodnionego zakresu 1.0.7-dev, a nie tylko najnowszych poprawek. Uwzględnić A18/A19 (w tym pełne nowe wymagania suwaka i okna propozycji, usunięcie propozycji DNS), A08, A10, A15, A16, A17, A14, A20 oraz A03/A04 w kolejności już zapisanej powyżej. Najpierw odczytać bieżący HEAD/PR/Actions oraz uzgodnione testy, nie powtarzać prac już udokumentowanych i potwierdzonych. Wewnątrz realizować etapy bez konieczności ręcznego wdrażania po każdej drobnej zmianie; celem jest pełny spójny blok do odbioru wersji dev oraz lista prób w czacie. Zachować numerację bloków, ustalone warunki i terminy cyklu wydawniczego, bezpieczeństwo i bramki CI; nie wciągać zadań 1.0.8/1.0.9 ani nie awansować automatycznie na beta/latest. Jeśli pełne kryterium wymaga rzeczywistej próby u właściciela, oznaczyć ją jako oczekującą, nie deklarować zaliczenia ani „DEV FINISH” przed spełnieniem bramek. **Komenda „wdroż SPDpage” otrzymana 28.12.2026 o 19:58 CET. Zakres w realizacji; nie publikować beta ani latest.**

**Pakiet implementacyjny 28.12.2026 (1.0.7-dev, stan przed końcowym CI):** po komendzie właściciela scalono lokalnie wszystkie pozostałe tory: A08 (diagnostyka, PSN/Portainer, status rzeczywistego odczytu i raport bez danych prywatnych), A10 (jednorazowy kod lokalny, bezpieczeństwo pierwszego hasła), A15/A19 (suwak w każdym układzie, niezależna edycja i komunikaty oraz podpowiedź URL; motyw domownika na dole), A18/A19 (osobne okno propozycji, jeden scroll, akcenty bursztynowe, istniejące DNS bez konwersji), A16 (wariant kontrastu własnych ikon bez zmiany oryginału), A17 (pobierany skrypt skrótu Windows), A14 (polityka beta→RC i pre-release, testy offline; instalacja samej polityki na gałęzi domyślnej dopiero przy zatwierdzonej becie), A20 (audyt 6 katalogów językowych, 124 pola widgetów, 21 wartości wyboru, 83 odziedziczone opisy pomocy oraz 13 już lokalizowanych integracji). Lokalne serie celowane: 112/112 główna integracja, 57/57 ikony/i18n, 25/25 regresja Automatyzacji po poprawkach, 24/24 audyt słowników i instrukcji, 11/11 offline polityka wydawnicza (serie częściowo nakładają się, nie sumować jako pełnego CI). Kompilacja wstępnego pakietu Next zaliczona, z ostrzeżeniami opcjonalnego sensora macOS; dokładny końcowy build/obrazy wymagają nowego CI. Lokalnie Chromium 151: 8/8 wariantów zakładek (desktop/mobile, przełącznik, zwijanie komunikatu, edycja, IP:port, rzeczywisty zapis kolejności na izolowanym YAML) i osobne okno propozycji z jednym scrollem zaliczone na wstępnym buildzie. Syntetyczny krótki smoke 0/61/200 usług (0/2/10 powtarzanych lokalnych metryk hostów, Linux x86_64, 9 CPU, 3 s pomiaru): brak błędów JS i poziomego overflow desktop/mobile; mediany ciepłej nawigacji 1785/2730/4031 ms, RSS 256/299/322 MiB; próbka za krótka na wnioski o CPU i rzeczywistej sieci. CI mierzy 60 s na każdym wariancie, bez przyjmowania niezweryfikowanych limitów. Lokalny pełny lint/test został przerwany po odnotowaniu wcześniejszego błędu testu Caddy na środowisku testowym; lint zmienionych plików po poprawkach i serie celowane sprawdzone, pełny lint i test obowiązkowe w CI. Dodano powtarzalne skrypty testów przeglądarkowych i pomiarów izolowanych oraz skrypt aktualizacji lokalnej. Pełny odbiór NASTY/PI-NODE i Windows nadal oczekuje na próbę właściciela. Bez deklaracji DEV FINISH lub publikacji beta/latest. Aktualny, zweryfikowany blok wraz z SHA/digestem zapisujemy po CI w `bloki.md`.

**Wynik końcowej weryfikacji 28.12.2026 (kod gotowy do odbioru):** [commit `cf55cc3705596e80c8ddabc0e9c71cccbfec3c35`](https://github.com/spdpcbuild-dev/spdpage/commit/cf55cc3705596e80c8ddabc0e9c71cccbfec3c35), [Docker image 52369763370](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52369763370) — **success**. Po pierwszym przebiegu 52368104229 (pełny lint OK, 2459/2461 testów; dwa testy ekranu walidacji wymagały aktualizacji mocka tłumaczeń) poprawiono testy z użyciem rzeczywistego katalogu EN; 22/22 lokalnie i 2461/2461 w pełnej CI, 650 plików; dodatkowo 11/11 offline polityka beta/RC. Kompilacja dokładnej rewizji, izolowany Chromium (8 wariantów zakładek i niezależne okno propozycji), pomiary 60 s 0/61/200 usług, start obrazu na AMD64 i ARM64, publikacja tagów `dev` oraz `1.0.7-dev` z manifestem `sha256:a03d0ca778003f5424bffe64fa389f402b8938c6727525911dd255d96dbeb57e` — zaliczone. [Gotowy blok aktualizacji](../bloki.md), sprawdza prawdziwy stack/manifest i odtwarza kontener bez ręcznego Recreate. Brak dowodu wykonania bloku na NASTY, rzeczywistego Caddy/PI-NODE, Windows i testów właściciela; nie deklarujemy zatwierdzonego odbioru na urządzeniach i nie promujemy beta/latest. Aktywacja automatycznej beta→RC na gałęzi domyślnej oraz etykieta blokera przed pierwszą betą pozostają osobnym etapem wydaniowym, bez naruszania istniejącego stable.

**A19 • poprawka po odbiorze na telefonie (28.12.2026):** wspólny nagłówek edycji zakładek ma trzy stałe kolumny (suwak z lewej, status pośrodku, przycisk listy po prawej), wyrównanie w pionie, zarezerwowaną wysokość po zniknięciu statusu, responsywne zawijanie tekstu i mniejszy odstęp nad listą w menu. Bez zmian edycji, kolorów lub 5 s. Rozszerzono smoke Chromium o geometrię wszystkich układów, 320 px i sześć języków. Testy celowane 8/8; końcowa weryfikacja pakietu i blok lokalnej aktualizacji opisane poniżej (odbiór użytkownika otwarty).

**A18/A19 • decyzja właściciela 28.12.2026, 21:21–21:23 CET (zastępuje wcześniejszy kierunek osobnego okna):** pozostawić pozycję Propozycje zakładek i widgetów oraz licznik w menu ustawień. Zawartość wyświetlać na normalnej podstronie Ustawień po prawej na desktopie, na telefonie standardowa nawigacja Wstecz. Zakładki nad widgetami, poziomy separator niezależnie od szerokości, jeden wspólny scroll panelu ustawień. Bez odrębnego okna, zapamiętywania jego geometrii i pionowego podziału. Zachować bursztynowe wyróżnienia, dostęp i działania. Automatyzacja ma osobną ikonę cyklu; Ustawienia strony zachowują MdTune. Wdrożyć razem z wyrównaniem suwaka, bez zmiany DNS i pozostałych funkcji. Wszystkie bloki przekazywać w czacie i zapisywać w bloki.md z datą i godziną przekazania (Europe/Warsaw). Wcześniejszy CI 52376079091: 2460/2461, brak angielskiej pozycji w opisie wydania poprawiono i test dokumentacji 9/9 zaliczono; końcowa weryfikacja pakietu opisana poniżej.

**A15/A18/A19 • weryfikacja poprawki 28.12.2026, 21:54 CET:** kod `8f1ec5d1dac1c8315e80d42b703a35a6f9001e55`, [CI 52380624613](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52380624613). Check (lint, 2462/2462 testów z 650 plików i 11/11 polityka wydania offline), build, 18 prób Chromium (desktop/mobile w tym 320 px, wszystkie układy zakładek, sześć języków i propozycje w panelu z poziomym separatorem/wspólnym scrollowaniem), trzy 60-sekundowe pomiary, budowa obu architektur oraz startup smoke **zaliczone**. Staging digest `sha256:dc548caecc1019a70ce67710be24165aac4cb6a7ede8abf077383120b12ff3a5` pobrany w obu próbach. Cały workflow ma wynik **failure wyłącznie na publish**: testowany SHA różni się od późniejszego HEAD dokumentacyjnego `02eb200eee8bb642dc722058548ac7af51f30cdb`. Brak promocji tagów dev/1.0.7-dev. Pierwotny blok z bramką CI 21:37 nie przejdzie; dostarczono w `bloki.md` blok zastępczy lokalnej budowy dokładnego sprawdzonego SHA o 21:54. Najnowszy kumulatywny blok wystarcza przy zgodnym istniejącym stacku, bez powtarzania poprzednich, chyba że jawnie wymieniono migracje/warunki wstępne. Odbiór na urządzeniach, wymagana publikacja i nowe wymaganie ukrywania sekcji (poniżej) pozostają otwarte. Bez deklaracji DEV FINISH.

| Syntetyczny scenariusz (runner Linux x86_64) | start serwera | zimna nawigacja | mediana 4 ciepłych | RSS po 60 s | CPU jednego rdzenia | żądania API/60 s |
|---|---:|---:|---:|---:|---:|---:|
| 0 usług | 1,54 s | 522 ms | 229 ms | 285,6 MiB | 0,08% | 12 |
| 61 usług, 2 lokalne syntetyczne metryki hostów | 1,51 s | 675 ms | 482 ms | 332,5 MiB | 2,05% | 73 |
| 200 usług, 10 lokalnych syntetycznych metryk hostów | 1,51 s | 975 ms | 905 ms | 353,5 MiB | 6,87% | 211 |

W każdym scenariuszu brak błędów JS i poziomego overflow na desktop/mobile. Wyniki syntetyczne (bez prawdziwych zewnętrznych usług), nie gwarancja wydajności NASTY ani nie przyjęte limity. Czas reakcji i zapis potwierdzono funkcjonalnie (edycja/kolejność zakładek); p95 i wydajność rzeczywistych integracji pozostają do pomiaru na sprzęcie właściciela.

**A15 • nowe wymaganie właściciela, 28.12.2026 21:43 CET (kolejna poprawka do odbioru):** w formularzu ustawień każdej zdefiniowanej sekcji dashboardu (tym samym, w którym zmienia się nazwę, ikonę i usuwa sekcję) dodać trwały przełącznik suwakowy z podpisem „Ukryj na stronie głównej” (odrębny od suwaka zwijania na ekranie głównym). Ukryta sekcja wraz z widgetami/usługami nie renderuje się na głównym dashboardzie (bez pustego miejsca, nagłówka i przełącznika zwijania); pozostaje w konfiguracji i edytorze sekcji z czytelnym statusem, możliwością ponownego pokazania bez odtwarzania ustawień oraz zachowaną kolejnością. Domyślnie wszystkie istniejące sekcje widoczne, bez usuwania danych. Ustawienie dotyczy tylko głównego dashboardu, nie zmienia automatycznie przypisań do stron domowników ani zakładek. Obsługa PL/EN/DE/ES/FR/IT, desktop/mobile, zapis i odczyt po przeładowaniu, niezależność od zwijania, zabezpieczenie dostępu edytora. Właściciel właśnie uruchamia poprzedni blok; na razie zapis planu, bez ruszania jego wdrożenia.\n
### DEV FINISH i lista odbiorowa dla właściciela

- Po ukończeniu poszczególnych bloków aktualizować stan zadań i dowody testów; obowiązkową skonsolidowaną listę odbiorową tworzy model zamykający pełną wersję dev, zgodnie z regułą odbiorową w sekcji 2.
- Gdy cały uzgodniony zakres 1.0.7-dev jest ukończony, nie pozostały niewdrożone wymagania ani błędy blokujące, lint, testy, build i wymagane próby uruchomienia/publikacji przeszły, nadać tej wersji status DEV FINISH. Nie oznacza to automatycznej promocji na beta ani latest.
- Zamknięcie każdej pełnej wersji dev obejmuje GitHub Release oznaczony jako pre-release (np. `1.0.7-dev`), kompletny opis zmian PL/EN oraz publikację zweryfikowanego wieloarchitekturowego obrazu AMD64/ARM64 w GHCR pod tagiem wersji dev i `dev`. Publikację wykonuje GitHub Actions; końcowy blok komend dla właściciela buduje lokalny obraz z dokładnie tego samego SHA, bez nadpisywania wieloarchitekturowego manifestu obrazem lokalnym. Potwierdzić faktyczny wynik publikacji, SHA i digest przed ogłoszeniem DEV FINISH.
- DEV FINISH zamyka zakres implementacji dev, a nie cały cykl wydania. Nie uruchamia automatycznego awansu na beta: najpierw minimum 10 dni testów pełnej wersji u właściciela i spełnienie warunków odbioru zgodnie z sekcjami 2 i 3. Mechanizm automatycznego awansu beta do RC pozostaje odrębnym wymaganiem A14; latest wyłącznie po akceptacji właściciela.
- Model kończący wersję automatycznie przygotowuje w czacie jedną skonsolidowaną listę odbiorową całej wersji, wynikającą z aktualnego PLAN.md, faktycznie zrealizowanych commitów, PR, notatek wydania i kryteriów odbioru. Zawiera wersję, dokładny SHA, digest obrazu, instrukcję wdrożenia, listę konkretnych prób z oczekiwanym rezultatem (desktop/mobile, autodetekcja i deprovisioning, języki, bezpieczeństwo, awarie, ustawienia, strony domowników, widgety, regresja), status testów automatycznych oraz znane ograniczenia. Próby manualne pozostają niezaliczone do czasu potwierdzenia przez właściciela.
- List nie generować ani nie publikować na GitHubie. Są przeznaczone dla właściciela w czacie modelu zamykającego wersję w danym kanale. PLAN.md pozostaje jedynym planem; nie dodawać osobnych plików z checklistami odbiorowymi.
- Minimum 10 dni testów właściciela liczyć od faktycznego uruchomienia pełnej wersji DEV FINISH na jego serwerze, nie od pierwszego częściowego bloku czy commitu. W tym okresie zbierać uwagi i poprawiać błędy, bez dodawania nowego zakresu; dalszy awans zgodnie z sekcją 2 i 3.

### Wykrywanie aplikacji z Caddy • jak ma działać

Zlecenie właściciela z 26 grudnia 2026. Rozwiązanie uniwersalne. Dwa hosty Docker, Caddy jako usługa systemowa i niezmieniony panel Caddy UI to scenariusz odbioru u właściciela. Obsłużyć też instalacje bez panelu i systemd, w tym Caddy w kontenerze oraz konfigurację bez API. Nie zakładać stałej liczby hostów, domen, ścieżek, portu administracyjnego ani sposobu uruchomienia. Wpis reverse proxy dodaje zewnętrzna automatyzacja, poza SPDpage.

**Źródło (A18)**

- Najpierw ustalić, skąd istniejący Caddy UI czyta konfigurację, i wybrać odczyt bez prawa zapisu. API administracyjne Caddy pozwala też zmieniać konfigurację i zwykle słucha tylko lokalnie, więc nie wystawiać go do sieci bez ograniczenia. Możliwe wyjście: plik konfiguracji podłączony tylko do odczytu albo pośrednik, który przepuszcza sam odczyt.
- SPDpage nie zmienia Caddy, Caddy UI ani AdGuard Home. Nie wymaga Caddy Docker Proxy ani etykiet na kontenerach.
- Adres DNS, protokół i IP:port pochodzą z Caddy. Docker i Portainer tylko uzupełniają: host, stack, kontener. Sam kontener bez wpisu w Caddy nie tworzy zakładki. Niejednoznacznego IP lub portu nie zgadujemy, pole zostaje puste.
- Odczyt źródła jest osobnym modułem z jednym wspólnym formatem wyniku. Pierwszy jest Caddy, a Traefik i Nginx Proxy Manager da się dodać później bez zmian w reszcie.

**Skanowanie (A18)**

- Działa na serwerze, także gdy nikt nie ma otwartej strony. Domyślnie co 5 minut, czas do zmiany w ustawieniach, obok przycisk „Skanuj teraz”. Dla nowych instalacji wyłączone, dopóki nie wskaże się źródła.
- **Czas oczekiwania** przed dodaniem zakładki: natychmiast (0 godzin) lub od 1 do 72 godzin, do wyboru w ustawieniach automatyzacji. Chroni przed zakładkami do aplikacji postawionych na próbę. Liczy się od pierwszego skanu, w którym aplikacja jest w Caddy i odpowiada. Aktualizacja lub restart kontenera nie liczy czasu od nowa, a zniknięcie wpisu z Caddy przed upływem kasuje oczekiwanie. Czekające aplikacje widać w ustawieniach z przyciskiem „Dodaj teraz”.
- Usługę rozpoznaje adres DNS i źródło, nie ID kontenera. Kolejny skan, restart i aktualizacja nie tworzą duplikatu. Istniejąca zakładka tej samej usługi nie jest duplikowana. Istniejący kafel lub widget bez zakładki nie blokuje utworzenia brakującej zakładki.
- Historia przebiegów, ostatni wynik i zrozumiały błąd są w ustawieniach. Bez kluczy i tokenów w logach i przeglądarce.
- Osobny panel „Automatyzacja” w głównych ustawieniach (koło zębate): niezależne opcje automatycznego dodawania zakładek, proponowania lub automatycznego dodawania widgetów, czyszczenia i czasów oczekiwania.

**Automatyczna zakładka (A18)**

- Dodaje się bez pytania: pełna nazwa, skrót 2–3 litery, ikona, adres z DNS, grupa oraz komentarz z IP:port. Grupę i ikonę wybierają mechanizmy, które już porządkują zakładki. Bez pewnego dopasowania trafia do grupy domyślnej, wybranej w ustawieniach, z ikoną zastępczą.
- Istniejące zakładki i sekcje zostają na miejscu. Wpis jest oznaczony jako automatyczny. To, co użytkownik zmieni ręcznie, zostaje na zawsze, a skan tego nie nadpisuje.
- **Uzupełnianie istniejących wpisów.** Zakładki i skróty dodane wcześniej po nazwie DNS, które nie mają komentarza, dostają z Caddy komentarz z IP:port. Dzieje się to przy pierwszym skanie, bez czasu oczekiwania, a dopasowanie idzie po dokładnym adresie DNS. Zmienia się tylko pusty komentarz: nazwa, ikona, grupa i adres zostają, a komentarza wpisanego ręcznie skan nie rusza. Gdy IP lub port zmieni się w Caddy, aktualizuje się tylko komentarz wpisany automatycznie. Całe uzupełnienie można cofnąć jednym kliknięciem.
- **Zasada adresu.** Link zakładki i skrótu to adres DNS, jeśli aplikacja ma go w Caddy. Gdy go nie ma, linkiem zostaje IP:port. Istniejący wpis z linkiem IP:port, dla którego Caddy zna DNS, trafia na listę proponowanych zmian: po zgodzie link zmienia się na DNS, a IP:port przechodzi do komentarza. Kopiowanie IP:port działa dla każdego wpisu, który go ma, w komentarzu albo w samym linku.
- Usunięta przez użytkownika automatyczna zakładka nie wraca przy następnym skanie.
- **Automatyczne czyszczenie (deprovisioning).** W ustawieniach automatyzacji dodać przełącznik czyszczenia nieaktywnych aplikacji oraz niezależny czas oczekiwania od 1 do 168 godzin (domyślnie 168 godzin, czyli 7 dni). Gdy skuteczne kolejne skany potwierdzą trwałe usunięcie aplikacji z Caddy, po wybranym czasie automatycznie usunąć jej zarządzaną zakładkę i powiązany widget, jeżeli istnieje. Użytkownik może dodatkowo włączyć czyszczenie trwale niedostępnej aplikacji mimo pozostawionej trasy, tylko przy poprawnym odczycie źródła i potwierdzonym działaniu hosta. Brak odpowiedzi Caddy, błąd odczytu, awaria hosta, restart albo pojedynczy timeout nie oznaczają usunięcia. Powrót aplikacji przed upływem czasu zeruje licznik. Ręcznych, niepowiązanych wpisów nie usuwać. Zachować usunięte elementy i ich konfigurację przez 30 dni z możliwością przywrócenia; nie usuwać kontenera, danych ani konfiguracji Caddy.
- Zapis idzie przez obecny edytor: historia, cofanie, kopia i komentarze w YAML działają jak dotąd.

**Edycja i powiadomienia (A19)**

- Suwak w panelu/strefie zakładek włącza lokalny tryb, w którym każda zakładka ma swój przycisk edycji (widoczny tylko w tym trybie). Otwiera ten sam formularz co Edytuj > Zakładki, bez drugiego miejsca na to samo.
- Formularz: nazwa, skrót, ikona, adres, grupa, komentarz.
- **Komentarz z IP:port po Ctrl + lewym przycisku myszy na zakładce**, z przyciskiem kopiowania, żeby wkleić adres do kafla bez wchodzenia w ustawienia. Ctrl + prawy przycisk myszy na zakładce kopiuje go od razu, zwykłe menu przeglądarki zostaje. Na telefonie długie przytrzymanie zakładki w rozwiniętym panelu zakładek otwiera możliwość edycji i podglądu wszystkich parametrów (nazwa, skrót, ikona, URL, grupa, komentarz z IP:port) oraz kopiowania adresu. Korzystać z tego samego formularza co na komputerze; krótki dotyk nadal otwiera skrót. Komentarz to zwykły tekst, nie link. Kopiowanie ma działać także na stronie bez HTTPS.
- Komentarz widzi tylko osoba z odblokowaną edycją. Bez niej serwer go nie wysyła, a na strony domowników nie wysyła go nigdy.
- Powiadomienie mówi, co i gdzie dodano, np. „Wykryto NetMap i dodano do grupy Sieć”, z przyciskami do zmiany grupy i edycji. Zostaje na liście także po ponownym otwarciu strony, widoczne tylko z dostępem do edycji.
- W tym samym powiadomieniu pytanie o widget, jeśli SPDpage ma go dla tej aplikacji: właściwy typ, wybór istniejącej lub nowej sekcji albo odrzucenie. Formularz ma już wpisany adres IP:port, więc widget nie zależy od DNS. Klucze wpisuje użytkownik. W ustawieniach automatyzacji domyślnie proponować widget do akceptacji; opcjonalny tryb automatycznego dodawania użytkownik włącza świadomie. Automat dodaje tylko jednoznacznie rozpoznany widget, jeśli dostępne są wszystkie wymagane dane i ustawienia sekcji; inaczej pozostawia propozycję do uzupełnienia. Odrzucone pytanie nie wraca.

- Po skutecznym zapisie automatycznej zakładki wysłać jedno powiadomienie przez skonfigurowane kanały z nazwą aplikacji, grupą, informacją o dostępnym dedykowanym widgecie i odnośnikiem do SPDpage. Widget domyślnie dodaje użytkownik, a automat tylko w ustawionym przez użytkownika trybie automatycznym. Wysyłka po stronie serwera także bez otwartej strony, w wybranym języku (sześć języków). Opcjonalne zdarzenia: dodanie widgetu, potwierdzona zmiana adresu lub usunięcie aplikacji, nieudany zapis zakładki. Deduplikacja po skanie i restarcie, ograniczone ponawianie dostarczenia; błąd wysyłki nie cofa zapisu. Bez sekretów i prywatnych adresów bez zgody.

**Odbiór**

- [ ] Nowa aplikacja na każdym z dwóch hostów, także o podobnej nazwie, daje jedną zakładkę z właściwym IP:port.
- [ ] Drugi skan, restart SPDpage, nowe ID kontenera i dwa skany naraz nie tworzą duplikatu.
- [ ] Ręczna zmiana nazwy, ikony, grupy i komentarza przetrwa skan.
- [ ] Caddy nie odpowiada, odpowiada pustą lub uszkodzoną konfiguracją, jeden host jest wyłączony: nic nie znika, błąd widać w historii.
- [ ] Kilka adresów jednej aplikacji, adres z gwiazdką, przekierowanie i strona bez reverse proxy nie tworzą przypadkowych zakładek.
- [ ] Samo najechanie nie wyświetla komentarza. Ctrl + lewy przycisk myszy pokazuje komentarz bez otwierania strony. Kopiowanie działa na komputerze i telefonie, z HTTPS i bez. Długie przytrzymanie w rozwiniętym panelu zakładek na telefonie otwiera pełny edytor i podgląd IP:port; zapis jest trwały. Bez odblokowanej edycji i na stronach domowników nie ma go w danych strony.
- [ ] Zakładka pojawia się natychmiast dla 0 godzin albo dopiero po ustawionym czasie; istniejący widget nie blokuje brakującej zakładki. Restart SPDpage i aktualizacja kontenera nie zerują oczekiwania.
- [ ] Czyszczenie wyłączone, potwierdzone usunięcie po wybranym czasie, aplikacja ponownie dostępna przed terminem, awaria hosta lub Caddy, opcjonalne czyszczenie niedostępnej aplikacji oraz odzyskanie zakładki i powiązanego widgetu. Ręczne niepowiązane wpisy i konfiguracja infrastruktury bez zmian.
- [ ] Istniejące zakładki i skróty z adresem DNS dostają IP:port, wpisy bez odpowiednika w Caddy i z własnym komentarzem zostają bez zmian. Cofnięcie przywraca stan sprzed uzupełnienia.
- [ ] Propozycja widgetu: przyjęta, odrzucona, nowa sekcja. Automatyczne dodawanie tylko po włączeniu opcji, bez duplikatów i z propozycją do uzupełnienia, gdy brak danych.
- [ ] Powiadomienia: jedna wiadomość na aktywny kanał po zapisaniu zakładki, właściwy język, propozycja widgetu tylko gdy dostępny, brak duplikatów po skanie i restarcie, działanie bez otwartej strony.
- [x] Lint, testy, build i zielony wynik GitHub Actions. Instrukcja i notatki wydania PL i EN. Potwierdzone dla bieżącego pakietu w przebiegu 52090936583. Pełna regresja przed DEV FINISH pozostaje obowiązkowa.

**Stan prac A18/A19 (27.12.2026)** — [PR #2](https://github.com/spdpcbuild-dev/spdpage/pull/2) scalono do dev jako `fb6c8360`. Runy [52005782832](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52005782832) i [52009954279](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52009954279) potwierdziły testy, start na amd64 i arm64 oraz publikację obrazów dev. Pierwszy run 51967511069 nie przeszedł lint, poprawkę potwierdził run 51968497300. Runy 51969708211 i 51970281165 zakończyły sprawdzenie PR sukcesem (lint, testy, build, bez publikacji). Run 51972095444 dla `65b451e6` przeszedł lint, 2341 testów i build kontrolny.

- Adapter plikowy zaadaptowanego JSON Caddy tylko do odczytu, opcjonalne dopasowanie Docker/Portainer, historia, zapisy i archiwizacja przez edytor, prywatne komentarze, propozycje widgetów i trzy kanały powiadomień. Pierwszy skan czeka na decyzję o brakujących wpisach zgodnie z propozycją poniżej.
- Kolejna poprawka w PR obejmuje dopasowanie zakładek IP przed konwersją na DNS, kopiowanie samego adresu z notatki, zabezpieczenie przed przyjęciem widgetu ze starym adresem, ostrzeżenia w historii oraz zmianę grupy z powiadomienia. Lokalnie 181/181 testów modułów SPDpage, build aplikacji i próby w Chromium 143 na danych testowych. Sprawdzono skan, widok po odblokowaniu i po zablokowaniu edycji, kopiowanie na końcu menu, długie przytrzymanie w emulacji dotyku 390 × 844, zapis zakładki, zachowanie ręcznych zmian po skanie i przyjęcie widgetu do nowej sekcji. Dodano notatki wydania PL/EN.
- Potwierdzono działanie lokalnego API w instalacji odbiorowej. Opcjonalny eksporter obsługuje lokalny port, gniazdo Unix oraz zaadaptowany JSON z pliku lub standardowego wejścia. SPDpage czyta wydzielony katalog tylko do odczytu. Przerwa w eksporcie zeruje odliczanie do czyszczenia. Dla usługi podanej z nazwy można sprawdzić dostępność z sieci Caddy bez zgadywania IP.
- Właściciel potwierdził odbiór wiadomości na Discordzie. Poszczególne zdarzenia automatyzacji i pozostałe kanały wymagają osobnych prób.
- Wariant odbiorowy korzysta z jednego kontenera SPDpage i pliku JSON Caddy tylko do odczytu. Próba odczytu z lokalnego API wykryła aplikacje, ale część tras pozostała niepotwierdzona. Po aktualizacji właściciel potwierdził na telefonie, że GUI rozpoznaje brak uprawnień do odczytu pliku. Montowanie tylko do odczytu nie nadaje praw systemowych. Dostęp należy zweryfikować jako użytkownik procesu SPDpage, a po podmianie pliku sprawdzić także jego ACL i aktualność montowania. Do sprawdzenia pozostają odczyt pliku przez użytkownika kontenera, aktualność po zmianie konfiguracji, dwa hosty, integracje, urządzenia fizyczne i pełna regresja. Odbiór A18/A19 pozostaje otwarty.

**Do potwierdzenia przez właściciela**

1. Pierwszy skan zastanie wszystkie obecne wpisy Caddy. Propozycja: dopasować je do istniejących zakładek, a brakujące pokazać raz na liście z przyciskiem „Dodaj wszystkie”. Od drugiego skanu nowe aplikacje dodają się same.

### Diagnostyka i kontrolki • jak ma działać

- GET `/api/spdpage/diagnostics` korzysta z istniejącej blokady edycji. Odczyt obejmuje proces SPDpage, liczbę błędów składni lub odczytu pięciu plików YAML oraz czas najnowszej lokalnej kopii z katalogu automatycznych kopii. Brak pliku jest pomijany. Wynik zero nie gwarantuje prawidłowej konfiguracji usług.
- `src/spdpage/diagnostics.js` klasyfikuje ostatni wynik. `widget-monitor.js` przechowuje tylko typ i stan zamontowanych widżetów. Dwie instancje tej samej usługi dają dwa wpisy. Widok nie skanuje pozostałych stron i nie odpytuje ponownie integracji.
- Raport JSON zawiera wersję, architekturę, czas pracy procesu, pamięć RSS, licznik błędów YAML, dostępność kopii oraz tablicę typów i stanów. Nie dodawać nazw, adresów, kluczy, ścieżek, treści błędów ani danych gracza.

| Kod     | Kontrolka do wykonania | Próba odbiorowa                                                      |
| ------- | ---------------------- | -------------------------------------------------------------------- |
| pending | niebieska              | pierwszy odczyt w toku                                               |
| empty   | szara                  | brak danych po zakończeniu odczytu                                   |
| ok      | zielona                | pusta lista kontenerów lub poprawny odczyt po awarii                 |
| expiry  | żółta                  | PSN zwraca od 0 do 7 dni ważności, brak daty nie wyzwala ostrzeżenia |
| auth    | czerwona               | problem z kluczem PSN lub rozpoznany status 401/403                  |
| down    | czerwona               | błąd transportu albo odpowiedź błędna jednej z usług Kubernetes      |

- Kliknięcie, dotyk, Enter i spacja otwierają opis kontrolki, Escape zamyka. Kontrolka ma nazwę dla czytnika ekranu. Link odnowienia klucza PSN zostaje, bez powtarzania komunikatów. Gdy nie znamy terminu ważności, nie zgadujemy.
- Czas ostatniej poprawnej odpowiedzi zmienia się przy każdej poprawnej odpowiedzi, także z tą samą wartością, a nie przy rysowaniu. Po zmianie konta lub hosta i po wylogowaniu stare dane znikają.
- Próba: działa → awaria → działa, także po ponownym otwarciu kafla, bez przeładowania strony. Awaria jednego widgetu nie zatrzymuje innych.
- Po zablokowaniu ustawień diagnostyka nie oddaje danych ani raportu.

## 5. Kolejne wersje

### 1.0.8 • MikroTik i rozszerzone kafle

- MikroTik Manager przez REST API RouterOS 7, tylko odczyt, w zwykłym i rozszerzonym wyglądzie.
- Rozszerzone kafle Sonarr, Radarr, Lidarr i Seerr: co nadchodzi, co się pobiera, prośby.
- Kontrolka stanu na kolejnych widgetach.

### 1.0.9 • Kreator i Portainer

- Portainer jako drugie źródło w tym samym wykrywaniu, dla aplikacji bez wpisu w Caddy. Bez pewnego adresu to tylko propozycje: można je zmienić, pominąć lub zignorować, a zapis wymaga zgody.
- Kreator: czysta instalacja, import, odtworzenie z kopii albo przykład. Wykrywanie jest w nim krokiem do pominięcia.
- Zapowiedź końca widoku klasycznego na stronie i lista tego, czego brakuje w nowym.

### 1.1.0 • Jeden widok, koniec klasycznego

- Jeden widok zamiast dwóch. Stare pliki YAML działają dalej, widgety `resources` i `glances` przechodzą do panelu hostów.
- Przejęcie nowszego Homepage, jeśli wyjdzie.
- Wyraźniejszy podział własnego kodu i kodu Homepage tam, gdzie dziś się zderzają.

### 1.1.1 • Hosty i powiadomienia

- Historia hostów z 7 i 30 dni oraz prognoza zapełnienia dysku.
- Powiadomienia o aplikacjach, nie tylko o hostach, z ciszą nocną.
- Wszystkie wymagania powiadomień, w tym A19 w 1.0.7, dotyczą wszystkich obsługiwanych kanałów, nie tylko Discorda. Wspólny model zdarzenia, treść, język, ważność, filtry, deduplikacja i zasady wysyłki; adapter kanału odpowiada wyłącznie za format techniczny i dostarczenie. Awaria jednego kanału nie blokuje pozostałych. Właściciel testuje Discord na własnej instalacji; pozostałe kanały sprawdzić testami adapterów i integracji, a rzeczywiste dostarczenie oznaczyć jako niepotwierdzone do czasu testu na danym kanale.
- Centralny mechanizm zdarzeń na serwerze, niezależny od otwartej strony, dla wszystkich monitorowanych usług i widgetów, także odziedziczonych z Homepage. Rozróżniać dostępność aplikacji, stan kontenera/hosta i stan API widgetu. Błąd API, 401/403, limit zapytań, brak danych lub pojedynczy timeout nie oznacza awarii aplikacji.
- Stany: pierwszy odczyt/nieznany, sprawny, chwilowa niedostępność, ostrzeżenie, potwierdzona awaria, powrót. Potwierdzać awarię kolejnymi próbami i konfigurowalnym czasem (propozycja 30/60/120 s, domyślnie 60 s). Pojedynczy błąd bez potwierdzenia nie wysyła alertu. Powrót zgłaszać tylko po uprzednio zgłoszonej awarii lub ostrzeżeniu. Pierwszy odczyt nie jest zmianą stanu.
- Kategorie włączane indywidualnie: awaria/powrót usługi, ostrzeżenie/błąd/powrót widgetu, zatrzymanie/uruchomienie/unhealthy kontenera, utrata/powrót hosta Docker, autodetekcja i zakładki A19, dostępność widgetu, aktualizacja SPDpage, progi CPU/RAM/dysku, wygasający SSL, błędy konfiguracji i kopii (jeśli źródło dostarcza wiarygodne dane).
- Powiadamiać o dostępności nowej wersji SPDpage oraz monitorowanej aplikacji, jeśli jej integracja udostępnia wiarygodną informację o aktualizacji. Zgłaszać potwierdzoną awarię integracji i jej powrót niezależnie od dostępności samej aplikacji. Monitorowana przez widget aplikacja, która rzeczywiście przestała działać, generuje alert o awarii usługi, nie tylko o błędzie widgetu. Nie zgadywać wersji ani dostępności na podstawie samego błędu API.
- W edytorze każdego widgetu/usługi dodać indywidualną opcję „Powiadomienia” (włącz/wyłącz), zapisywaną dla konkretnej instancji aplikacji. Użytkownik sam wybiera usługi krytyczne. Proponowane ustawienie domyślne dla nowych widgetów: wyłączone, do świadomego włączenia. Globalne kategorie zdarzeń i aktywne kanały (Discord, Telegram i pozostałe obsługiwane) obowiązują również lokalnie; wyłączony widget nie generuje alertów dotyczących tej instancji, ale pozostaje monitorowany i pokazuje stan na dashboardzie. Nie wyłącza to niezależnych globalnych alertów hosta ani zdarzeń autodetekcji. Zachować istniejące ustawienia przy migracji.
- Odbiór indywidualnych ustawień: dwie aplikacje tego samego typu, alerty włączone tylko dla jednej; awaria, powrót, błąd integracji i dostępna aktualizacja; brak powiadomień dla wyłączonej instancji, widoczny stan obu widgetów, ustawienie trwałe po restarcie i identyczne reguły we wszystkich kanałach.
- Wysyłać tylko przy zmianie potwierdzonego stanu, nie przy każdym odczycie. Deduplikacja i trwały stan po restarcie, ograniczenie częstotliwości, agregacja alertów zależnych od niedostępnego hosta, cisza nocna, kontrolowane ponawianie dostarczenia. Zachować istniejące ustawienia i test powiadomień. Nie zwiększać niepotrzebnie liczby zapytań API.
- Odbiór: pojedynczy timeout bez alertu, trwała awaria i powrót po jednym alercie, błąd autoryzacji widgetu przy działającej aplikacji, awaria hosta bez lawiny alertów, restart bez duplikatów, cisza nocna, wyłączona kategoria i sześć języków.

### 1.1.2 • Kopie, szukanie i motywy

- Automatyczna kopia konfiguracji także poza ten dysk.
- Ctrl+K szuka w skrótach, hostach, notatkach i ustawieniach.
- Eksport i import własnego motywu jednym plikiem.

### 1.1.3 • Dom i sieć na kaflach

- Home Assistant: wybrane czujniki i stany, tylko odczyt.
- Rozszerzone kafle AdGuard Home, Uptime Kuma i Speedtest Tracker. UPS i Proxmox po ocenie.
- Porządki przed 1.2: szybkość, klawiatura, czytniki ekranu, dokumentacja.

### 1.2.0 • Konta domowników

- Każdy domownik loguje się i widzi swoją stronę, a właściciel całość. Projekt do akceptacji przed 1.1.3.
- Zapamiętanie sesji, wylogowanie urządzeń, opcjonalne 2FA i logowanie przez GitHub dla właściciela.

### Później, bez daty

- [ ] **Universal parcel tracking widget / Uniwersalny widget śledzenia przesyłek (29.12.2026; version to be agreed / wersja do ustalenia).**
  - **EN:** One dashboard widget for multiple domestic Polish and international shipments. Add/edit/remove tracking numbers in the GUI, optionally provide a friendly label and manually choose a carrier when autodetection is ambiguous. Evaluate official APIs and/or a multi-carrier tracking provider (candidate coverage: InPost, Poczta Polska, ORLEN Paczka, DPD, DHL, GLS, UPS, FedEx, USPS, Royal Mail and Cainiao; verify actual coverage, licensing, authentication, rate limits and costs before implementation). Show carrier, last confirmed status, last update, delivery estimate only when supplied, a tracking link and compact multi-parcel count/list; handle delivered parcels, stale data and API errors clearly. Optional per-parcel status-change/delivery notifications through existing SPDpage notification settings. Keep API credentials server-side, do not expose tracking numbers to other household profiles without authorization, use cached configurable polling and synthetic fixtures for tests. Localize UI in all supported SPDpage languages, including EN and PL; document actual supported providers and setup EN first, PL second. No reliance on a paid provider without owner approval; no assumption that carrier API access is free. Acceptance: multiple shipments with different carriers, domestic and international, refresh/restart, unavailable provider/limits, responsive desktop/mobile, no duplicate notifications. Scope is planned, not implemented.
  - **PL:** Jeden widget do monitorowania wielu przesyłek krajowych i zagranicznych. Dodawanie, edycja i usuwanie numerów śledzenia z GUI, opcjonalna własna nazwa oraz ręczny wybór przewoźnika, gdy autodetekcja jest niejednoznaczna. Analiza oficjalnych API lub dostawcy wieloprzewoźnikowego (kandydaci: InPost, Poczta Polska, ORLEN Paczka, DPD, DHL, GLS, UPS, FedEx, USPS, Royal Mail i Cainiao; przed implementacją sprawdzić faktyczny zasięg, licencje, autoryzację, limity i koszty). Przewoźnik, ostatni potwierdzony status i czas aktualizacji, przewidywane doręczenie tylko jeśli źródło je zwraca, link śledzenia oraz zwarta lista/licznik wielu paczek. Czytelny stan doręczenia, nieaktualnych danych i błędów API. Opcjonalne powiadomienia o zmianie statusu/doręczeniu w istniejącym systemie powiadomień SPDpage. Klucze API po stronie serwera, numery przesyłek nie są udostępniane innym profilom bez zgody; konfigurowalny cykl odpytywania z cache i testy na fikcyjnych danych. Tłumaczenia wszystkich obsługiwanych języków SPDpage, w tym EN/PL; dokumentacja faktycznie obsługiwanych przewoźników i konfiguracji EN, następnie PL. Bez uzależniania od płatnego dostawcy bez zgody właściciela; nie zakładać darmowego dostępu do API. Odbiór: równoległe paczki różnych przewoźników, krajowe i zagraniczne, odświeżenie/restart, niedostępność/limity API, widok desktop/mobilny, brak duplikatów powiadomień. Zakres planowany, bez implementacji.

- Swobodny pulpit: dowolne położenie i rozmiar kafli, pinezki, widoki tymczasowe, osobny układ na telefonie. Kandydat na 1.3.0, najpierw prototyp.
- Traefik i Nginx Proxy Manager jako kolejne źródła wykrywania, szablony, tryb kiosk, kolory sekcji.

### Uzgodnienia do późniejszych wersji

**MikroTik (1.0.8).** Najpierw wersja API i dostępne pola na zanonimizowanej próbce: model, RouterOS, czas pracy, procesor, pamięć, temperatura, WAN, DHCP, Wi-Fi. Nieobsługiwane pola ukryć. Sprawdzić pełną i częściową odpowiedź, brak dostępu, przekroczenie czasu, powrót i telefon.

**Portainer jako źródło (1.0.9).** Rozszerza wykrywanie z 1.0.7, bez drugiego mechanizmu. Odczyt na serwerze, klucz nie trafia do przeglądarki. Proponowany format jednego wyniku:

```json
{
  "sourceId": "source-1",
  "environmentId": "env-1",
  "serviceKey": "project/service",
  "name": "Example",
  "url": null,
  "icon": null,
  "widget": null,
  "group": null,
  "decision": "suggest"
}
```

- Identyfikator to źródło, środowisko i usługa (w Compose projekt i usługa), więc nowe ID kontenera po aktualizacji nie tworzy duplikatu.
- Adresu reverse proxy nie zgadujemy. Gdy go brak, użytkownik wkleja link. Pierwszeństwo ma adres wybrany ręcznie.
- Każdą propozycję można dodać jako skrót, zakładkę lub widget, zmienić albo zignorować. Zapis dopiero po zatwierdzeniu, anulowanie niczego nie zmienia. Zatrzymany kontener lub niedostępne źródło nie usuwa skrótów.
- Po starcie nowe aplikacje pokazywać dyskretnie i nie ponawiać tej samej sugestii.
- Próba: 61 aplikacji na dwóch hostach, powtórzone nazwy, zmiana ID, niedostępny host, drugi odczyt, własna ikona.

**Kreator (1.0.9).** Prosty przypadek w mniej niż pięć minut bez YAML. Sprawdzić każdą ścieżkę, cofnięcie, przerwanie, ponowne otwarcie i zmianę konfiguracji w tym samym czasie. Po błędzie istniejące dane zostają.

**Konta (1.2.0).** Działanie bez usług zewnętrznych, odzyskiwanie dostępu przy 2FA, jawna lista kont GitHub, przeniesienie obecnych sesji. Proste strony dla domowników zostają.

**Swobodny pulpit (bez daty).** Zachować klasyczny układ sekcji z automatycznym wypełnianiem. Dodać opcjonalny swobodny pulpit z pustymi przestrzeniami, dowolnym położeniem i skalowaniem kafelków, opcjonalnymi grupami oraz samodzielnymi ikonami z linkiem. Przesuwanie i zmiana rozmiaru uchwytami mają działać myszą i dotykiem. Po ponownym otwarciu układ ma przetrwać. Ustalić zachowanie przy kolizjach i na węższym ekranie, w tym niezależny układ mobilny. Zmiana trybu ma zachować klasyczną konfigurację.

- Treść korzysta z dostępnego miejsca. Mały widget World of Tanks pokazuje najważniejsze liczby i mniej pojazdów. Powiększenie odsłania dalsze pozycje bez utraty ustawień. Unikać uciętych wierszy.
- Pinezka pozwala zakotwiczyć element na stałe. Rozróżnić trwałość i blokadę przesuwania, a szczegół interakcji sprawdzić w prototypie.
- Można wyciągnąć tymczasowy wykres CPU z Beszela, ustawić czas, przypiąć go przed upływem terminu lub zamknąć. Po terminie znika wyłącznie tymczasowy widok. Zatrzymać związane z nim odświeżanie. Przykładowe czasy to 5, 15, 30 minut, 1 lub 2 godziny, własny termin albo koniec sesji.
- Do rozważenia w dalszym etapie pozostają kolory sekcji, harmonogram motywów, import i eksport motywów, współdzielone szablony oraz tryb kiosk. Nie są warunkiem wdrożenia pulpitu.

## 6. Publikacja obrazów

| Gałąź  | Obraz w `ghcr.io/spdpcbuild-dev/spdpage` | Przykład wersji | Obraz lokalny    |
| ------ | ---------------------------------------- | --------------- | ---------------- |
| dev    | `:dev`                                   | `:1.0.7-dev`    | `spdpage:dev`    |
| beta   | `:beta`                                  | `:1.0.7-beta.1` | `spdpage:beta`   |
| rc     | `:rc`                                    | `:1.0.7-rc.1`   | `spdpage:rc`     |
| latest | `:latest`                                | `:1.0.7`        | `spdpage:latest` |

- Gałęzie beta i rc jeszcze nie istnieją. Powstają przy pierwszym awansie. Stabilna jest 1.0.6.
- Beta powstaje raz, z numerem X.Y.Z w `package.json`. RC i latest dostają ten sam, sprawdzony obraz (digest), bez ponownego budowania i bez pobierania nowszego dev.
- Obraz przed awansem startuje na amd64 i arm64. Nieudana próba zostawia dotychczasowe kanały bez zmian.
- Awans na latest wymaga pliku `docs/releases/X.Y.Z.md` w dwóch językach. Istniejącego wydania nie nadpisujemy. Poprzedni digest zostaje jako punkt powrotu.

### Do zrobienia • A14

- [ ] Zadanie, które po 5 dniach bety samo przenosi ją na RC i zatrzymuje się przy oznaczonej usterce blokującej. Dziś trzeba uruchomić workflow ręcznie z numerem i digestem.
- [ ] Wydanie „Pre-release” na GitHubie dla RC. Dziś wydanie powstaje tylko dla latest.
- [ ] Informacja o RC na stronie projektu i w README. Strona powstaje z latest, więc musi tam trafić bez kodu RC.
- [ ] Próba na osobnym przykładzie: sukces, nieudany start na jednej architekturze, zmiana dev podczas bety, usterka w RC, dwa przebiegi naraz, powtórzone wydanie. W każdym złym przypadku latest bez zmian.

### Tekst ogłoszenia Release Candidate

Do wydania na GitHubie, README i strony projektu. Podmienić numer i datę, usunąć po wydaniu wersji stabilnej.

> **SPDpage 1.0.7 Release Candidate jest gotowy do testów.** To wersja, która ma zostać następnym stabilnym wydaniem, najwcześniej DD.MM.RRRR. Jeśli możesz, uruchom ją obok swojej obecnej i daj znać, co działa, a co nie: przyda się każda uwaga, także ta najmniejsza. Przed próbą zrób kopię w Ustawienia > Kopia zapasowa. Obraz: `ghcr.io/spdpcbuild-dev/spdpage:rc`. Uwagi: [zgłoszenia na GitHubie](https://github.com/spdpcbuild-dev/spdpage/issues). Stabilna wersja to nadal `latest`.

> **SPDpage 1.0.7 Release Candidate is ready for testing.** It is meant to become the next stable release, on YYYY-MM-DD at the earliest. If you can, run it beside your present one and tell us what works and what does not: every remark helps, even the smallest. Make a backup first in Settings > Backup. Image: `ghcr.io/spdpcbuild-dev/spdpage:rc`. Remarks: [issues on GitHub](https://github.com/spdpcbuild-dev/spdpage/issues). The stable version is still `latest`.

### Lokalna budowa i pełne wdrożenie u właściciela

**Wymaganie właściciela od 28.12.2026 (obowiązuje wszystkie modele, także Claude):** po każdym ukończonym pakiecie zmian dostarczyć w czacie JEDEN kompletny, gotowy do wklejenia blok poleceń na NASTY. Blok ma nie tylko zbudować obraz, lecz także automatycznie odtworzyć i uruchomić właściwy istniejący kontener SPDpage. Właściciel nie ma wykonywać ręcznego „Recreate” ani innych kliknięć w Portainerze. Nie wystarczy samo `docker build` lub `docker restart`.

- Przed przekazaniem bloku sprawdzić faktyczny wynik CI na GitHubie oraz podać wersję i pełny SHA kodu z właściwego kanału. Budować z dokładnie tego SHA w tymczasowym katalogu (także gdy polecenia uruchomiono w katalogu domowym); nie nadpisywać lokalnej pracy ani historii gałęzi. Zachować oznaczenia obrazu i tag lokalny `spdpage:dev` (analogicznie dla innych uzgodnionych kanałów). Nie nadpisywać manifestu wieloarchitekturowego w GHCR.
- Przed odtworzeniem jednoznacznie ustalić istniejący stack, usługę, manifest Compose oraz niezbędne pliki środowiska. Wykorzystać rzeczywistą konfigurację, np. `docker compose ... up -d --no-deps --force-recreate --no-build --pull never <usługa>` dla już zbudowanego obrazu, albo obsługiwany mechanizm aktualizacji Portainera. Nie zgadywać nazw, portów, ścieżek, zmiennych ani sekretów; jeśli brakuje tych danych, poprosić o bezpieczny odczyt tylko potrzebnych metadanych. Nigdy nie zapisywać sekretów lub prywatnej konfiguracji NASTY w publicznym repozytorium.
- Utrzymać dotychczasowe woluminy i bind mounty, pliki konfiguracji, zmienne, porty, sieci, uprawnienia, nazwę oraz politykę restartu. Nie zatrzymywać innych usług, nie usuwać woluminów, nie wykonywać `compose down` całego stacka ani operacji prune. Nie usuwać starego kontenera przed poprawną budową i weryfikacją warunków odtworzenia. Zachować poprzedni obraz jako punkt wycofania.
- Po odtworzeniu zweryfikować nowy identyfikator obrazu, uruchomienie, stan zdrowia (jeżeli skonfigurowany) lub odpowiedź aplikacji, oraz pokazać krótkie podsumowanie i ewentualny błąd. W razie niepowodzenia nie wypisywać sukcesu; podać bezpieczny sposób przywrócenia poprzedniego obrazu z zachowaniem tych samych danych. Dokładny blok generować dla zweryfikowanej konfiguracji właściciela, nie dla przykładowego stacka.

## 7. Zadania i współpraca

Dwa tory: **interfejs** (wygląd, kafle, widgety, instrukcja, strona) i **zaplecze** (serwer, testy, publikacja obrazów, pomiary). Jeden tor robi, drugi sprawdza.

| ID  | Wersja        | Stan   | Tor       | Zakres                                                                                                                     |
| --- | ------------- | ------ | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| A01 | 1.0.6         | gotowe | zaplecze  | [Audyt](AUDIT-1.0.6.md)                                                                                                    |
| A03 | 1.0.7         | w toku | zaplecze  | Testy na dev i pomiary bazowe                                                                                              |
| A04 | 1.0.7         | w toku | zaplecze  | Regresja edycji, importu, dostępu i awarii                                                                                 |
| A08 | 1.0.7         | w toku | oba       | Diagnostyka i kontrolki na kaflach. PR #1 zamknięty bez scalenia. Ustalone dwa konflikty do rozwiązania w nowym PR.                                                 |
| A10 | 1.0.7 i 1.2.0 | plan   | zaplecze  | Pierwsze hasło teraz, konta, 2FA i GitHub w 1.2.0                                                                          |
| A14 | 1.0.7         | plan   | zaplecze  | Automatyczny awans i „Pre-release”. Informacja o RC na stronie: interfejs                                                  |
| A15 | 1.0.7         | w toku | interfejs | Geometria okien, przełączniki, układ i ergonomia dashboardu. Strony domowników: wybór i zapis własnego motywu na serwerze, bez edycji innych ustawień. Ustawienia sekcji: trwały suwak ukrywania na głównej stronie. Pogrupowane menu ustawień i odrębna informacyjna podstrona powiadomień. Otwarty odbiór na urządzeniach. |
| A16 | 1.0.7         | plan   | interfejs | Ciemne i jasne własne ikony                                                                                                |
| A17 | 1.0.7         | plan   | interfejs | Skrypt ze skrótem na pulpity                                                                                               |
| A18 | 1.0.7         | w toku | zaplecze  | Źródło JSON tylko do odczytu i mechanizmy automatyzacji na dev. Otwarty odbiór na dwóch hostach. |
| A19 | 1.0.7         | w toku | interfejs | Edycja zakładek, komentarze pod Ctrl + lewym przyciskiem, filtry powiadomień i widgety na dev. Wyróżnienie oczekujących aplikacji/propozycji w Automatyzacji i licznik w menu. Otwarty odbiór na urządzeniach. |
| A20 | 1.0.7         | w toku | oba       | Poprawka synchronizacji języka i HBM zrealizowana w pakiecie A15/A20; test sześciu języków. Otwarty odbiór na pulpicie właściciela i pełny audyt interfejsu/widgetów. |
| A11 | 1.0.8         | plan   | interfejs | MikroTik Manager                                                                                                           |
| A09 | 1.0.9         | plan   | oba       | Portainer jako źródło: zaplecze. Podgląd propozycji i kreator: interfejs                                                   |
| A06 | 1.1.0         | plan   | zaplecze  | Granice modułów i zderzenia z kodem Homepage                                                                               |
| A07 | bez wersji    | plan   | zaplecze  | Demo na GitHub Pages                                                                                                       |
| A12 | po 1.2.0      | plan   | oba       | Swobodny pulpit                                                                                                            |

- Przed pracą pobrać `origin/dev`, sprawdzić otwarte PR i ten dokument. Większa zmiana kodu na krótkiej gałęzi z PR do dev.
- Wspólne pliki (tłumaczenia, rejestry widgetów, strona główna, workflow) zmienia naraz jeden tor. Bez nadpisywania cudzych commitów i bez force push.
- Po pracy zaktualizować tu stan zadania: commit lub PR, uruchomione testy, ograniczenia, następny krok.

## 8. Jakość

- **Regresja.** Czysty start, istniejące YAML Homepage z komentarzami i zmiennymi, edycja formularza, przenoszenie, cofanie, błędny YAML, zapis z dwóch kart, brak uprawnień, pełny dysk, restart w trakcie zapisu, odtworzenie ZIP na pustej konfiguracji. Testować w izolacji na fikcyjnych danych. Zweryfikować ochronę sekretów i raport diagnostyczny.
- **Integracje.** Brak internetu, niedostępność jednego hosta, Portainera lub Beszela, nieaktualny token, ograniczony dostęp, pusta odpowiedź i powrót danych. Pozostałe widgety nadal działają. Przy wykrywaniu rozróżniać brak dostępu od braku usług.
- **UI.** Testy przeglądarkowe, porównania wizualne motywów, szerokości telefonu i komputera, języków, klawiatury i kontrastu. Sprawdzić wzrost tekstu i ukrywanie nadmiaru danych. Ocenić pokrycie własnych modułów osobno od kodu odziedziczonego. 85% było sugestią, nie ustalonym progiem wydania.
- **Wydajność.** Porównać pusty pulpit, 61 przykładowych aplikacji na dwóch hostach i wariant 200 kafelków z 10 hostami. Zapisać SHA, obraz, CPU, RAM, środowisko, liczbę kart, interwały i czas próby. Zmierzyć zimny i ciepły start, pamięć i CPU w spoczynku, czas zapisu, opóźnienie UI, liczbę wywołań API na minutę i zachowanie po zamknięciu wykresu. Powtórzyć w tych samych warunkach, raportować medianę i p95 przy odpowiedniej liczbie próbek. Najpierw pomiar, potem decyzja o limitach. Wstępne hipotezy to 200 MB, 1% jednego rdzenia, 2 s do widoku w LAN, 100 ms reakcji UI i 500 ms zapisu. Brak wyniku pomiarów.
- **Architektura.** Wydzielać stopniowo odpowiedzialności edytora, wyglądu, hostów, widgetów, alertów, kopii, logowania, wykrywania i diagnostyki. Rozważyć wersjonowanie własnego schematu przy pierwszej niekompatybilnej zmianie. Sprawdzić walidację, migrację i powrót bez zmiany formatu plików Homepage. TypeScript oceniać tam, gdzie zmniejszy liczbę błędów. Bez obowiązkowego przepisywania aplikacji.

| Środowisko                                                   | Stan i źródło                                                                                            |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Ubuntu Server, Portainer, Docker Compose                     | Działanie zgłoszone przez właściciela. Przy kolejnym teście zapisać konkretne wersje i sposób wdrożenia. |
| Chrome na komputerze i Androidzie, przeglądarka Xiaomi       | Działanie zgłoszone przez właściciela.                                                                   |
| Ubuntu runner amd64 i arm64                                  | Próby startowe CI dla 1.0.6 potwierdzone w audycie.                                                      |
| Linux Mint, Edge                                             | Do osobnego potwierdzenia.                                                                               |
| Firefox                                                      | Brak odnotowanego wyniku.                                                                                |
| Raspberry Pi, Debian, Proxmox LXC, Unraid, TrueNAS, Synology | Testy na właściwych platformach lub potwierdzenia społeczności.                                          |
| Caddy, Traefik, Nginx Proxy Manager                          | Instrukcje dla konkretnego wariantu proxy dopiero po weryfikacji.                                        |
| macOS, Safari, iOS                                           | Poza planem własnych testów właściciela.                                                                 |

Rozróżniać potwierdzenie autora, potwierdzenie społeczności i brak weryfikacji. Dla każdej nowej instrukcji zapisać datę, wersje, zakres i wynik. Sukces na jednym systemie nie dowodzi działania na pozostałych.

## 9. Demo i społeczność

Zostajemy przy GitHub Pages bez osobnej domeny. Planowana ścieżka `/spdpage/demo/` z przyciskiem „Wypróbuj demo”. Priorytetem jest możliwość samodzielnego przeklikania aplikacji. Osobna seria filmów instruktażowych nie jest potrzebna do uruchomienia dema.

Współdzielić rzeczywiste komponenty aplikacji, motywy, języki, formularze i edytor. Wariant statyczny potrzebuje osobnego źródła danych w przeglądarce, ponieważ strona dziś używa logiki serwerowej. Symulować hosty, stany, historię i integracje. Każdy odwiedzający edytuje własny lokalny przykład z resetem. Nie przyjmować prawdziwych tokenów i nie łączyć się z infrastrukturą. Przy zmianach wersji sprawdzić zgodność zapisanych danych. Automatycznie budować demo wraz ze stabilnym wydaniem. Porównać przepływy, zrzuty desktopowe i mobilne oraz czasy interakcji z wersją self-hosted. Nie deklarować zgodności 1:1 przed pomiarem.

Przykłady do selekcji obejmują homelab, multimedia, smart home, gry, rodzinę, sieć i backup. Strona może uzupełnić demo o przykładowe konfiguracje, wyszukiwarkę dokumentacji, czytelniejszy numer wydania, statystyki i publiczną roadmapę po akceptacji.

Demo nie wstrzymuje żadnego wydania, a decyzja o jego publikacji jest osobna. Galeria i dyskusja: wątek na forum SPD PC. Reddit najwcześniej 24 stycznia 2027, po sprawdzeniu zasad społeczności. Bez publikowania w imieniu właściciela bez zlecenia.

### Uzupełnienie A15/A18/A19 • 28.12.2026, wieczór
- W zatwierdzonym menu ustawień jedna lista bez dodatkowych poziomów, z dyskretnymi nagłówkami i separatorami: **Wygląd i użytkowanie** (Ustawienia strony, Motyw i tapeta, Układ strony, Język i dostęp, Na telefonie, Strony dla domowników); **Automatyzacja i powiadomienia** (Automatyzacja, Propozycje zakładek i widżetów, Powiadomienia, Ustawienia powiadomień); **Administracja** (Pliki konfiguracji, Kreator i import, Kopia zapasowa, Diagnostyka); **Informacje** (O SPDpage).
- Powiadomienia wyłącznie informacyjne, na górze bieżące problemy hostów i dysków, poziomy separator, następnie zdarzenia automatyzacji; jedna przewijana podstrona bez przycisków Edytuj lub Zmień grupę. Konfiguracja kanałów i progów osobno, w Ustawieniach powiadomień. Zachowana autoryzacja, istniejące źródła, jasne i ciemne motywy, sześć języków.
- W ustawieniach każdej sekcji usług na stronie głównej: suwak „Ukryj na stronie głównej”, niezależny od zwijania. Zapamiętuje własny stan, nie usuwa usług/widgetów ani ich kolejności, nie pozostawia pustego miejsca. Przywracanie z ustawień. Nie wpływa na strony domowników i zakładki.
- Zachować wszystkie trwałe dane istniejącej instalacji, również pliki zgodności wstecznej; nie usuwać ich przy odtwarzaniu kontenera. Zmiany kodu do sprawdzenia pełnymi testami i CI; odbiór na hoście właściciela.


### Weryfikacja nowego pakietu 1.0.7-dev — 28.12.2026, 22:32 CET
Kod [`0192dfe062d9a6293fc1004f2ee4d75558104ecd`](https://github.com/spdpcbuild-dev/spdpage/commit/0192dfe062d9a6293fc1004f2ee4d75558104ecd), [CI 52387006045](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52387006045) — success: lint, 2444/2444 testy (650 plików), 11/11 offline polityka wydania, build, rzeczywiste próby przeglądarkowe (w tym nowa nawigacja i powiadomienia desktop/mobile), pomiary, start amd64/arm64 i promocja manifestu `sha256:5d37f22faa3e6aecb3b6ec2694d9e5ab3b06c9fe82e4978b4f9305e1e7892d0f` do tagów dev/1.0.7-dev. Uzupełnienie A15/A18/A19 zrealizowane. Blok kumulatywny w bloki.md, lista odbiorowa w lista_odbiorowa.md. Odbiór właściciela po uruchomieniu, min. 10 dni; wersja nie jest jeszcze publiczną betą.
Na końcu każdego etapu danej wersji (DEV, beta, RC) uzupełnij główny lista_odbiorowa.md z wersją, dokładnym SHA, potwierdzonym CI i scenariuszami oraz oczekiwanym wynikiem; przekazuj też w czacie. Usuń nieudane polecenia z bloki.md, przyczynę pozostaw w planie/statusie. Dokumentację wyniku zapisuj po zakończeniu publikacji obrazu (guard tego samego HEAD).

### Ustalenie właściciela 28.12.2026, 22:43
- Właściciel 28.12 potwierdził wygląd nowego menu ustawień na własnej instalacji: „wygląda jak perełka”. To potwierdzenie wyglądu; pozostałe scenariusze odbiorowe nadal wymagają sprawdzenia.
- Na 31.12.2026 właściciel planuje awans 1.0.7-dev do publicznej bety, po zatwierdzeniu faktycznego odbioru. Zastępuje wcześniejszy orientacyjny termin tego konkretnego etapu DEV; nie znosi odrębnych bramek i decyzji właściciela dla beta/RC/produkcji. Wydanie DEV zostaje pre-release, `latest` bez zmian.

### 28.12.2026, 22:48 — korekta kosmetyczna zakładek
Właściciel zgłosił nierówną wysokość separatorów grup zakładek przy dłuższych nazwach. Teksty mogą się zawijać, ale separatory i pierwsza pozycja mają być na jednym poziomie w każdym responsywnym rzędzie. Wyrównanie przez subgrid, bez zmiany nazw/typografii i innych widoków. Lokalna geometria w realnym Chromium: 12/12 kombinacji szerokości 1100, 980 (zoom 115%), 900, 720, 460, 340 × normalny/tylko ikony, różnica <1 px. Pełny CI oczekuje. Opis istniejącego pre-release pozostaje bez zmian na życzenie właściciela; obraz dev do aktualizacji po CI.

28.12, 23:03 CET: poprawka `6bea39b8034f60bbfea471918efb5ceecab2f5ea` CI 52392724620 success, smoke AMD64/ARM64, obraz dev opublikowany `sha256:8ea0ed8523af3f4a0eea0fc1880afe14155d6b119db84bfc1ce4a162f9e660a2`, opis release bez zmian. Blok w bloki.md, lista odbiorowa uzupełniona. Odbiór na hoście oczekuje.


### 28.12.2026, 23:11 CET — jednorazowa decyzja właściciela o wydaniu 1.0.7
Właściciel potwierdził poprawkę separatorów na własnej instalacji i wyraźnie zatwierdził pominięcie beta oraz RC tylko w wersji 1.0.7 („pomijamy beta, najwyżej zrobię hotfixy”, „awansuj na main 1.0.7, zaktualizuj obraz”). Zastępuje wcześniejszy plan awansu 31.12 dla tej wersji, nie znosi bramek przyszłych wydań. Nie deklarujemy pełnego wielodniowego odbioru beta/RC. Kod wejściowy `6bea39b8034f60bbfea471918efb5ceecab2f5ea` i późniejsze wyłącznie dokumentacyjne zmiany w dev `1fad06707f8684b3ea90579ea6a67bf703379790`; CI 52392724620 success. Wersja stabilna powstaje z tego drzewa z oznaczeniem 1.0.7, a historia poprzedniego latest pozostaje rodzicem. Jednorazowy workflow wymaga ponownego lint/testów/builda, przeglądarkowej weryfikacji i uruchomienia faktycznego obrazu AMD64/ARM64; dopiero potem promuje dokładny manifest, gałęzie latest/main i wydanie 1.0.7. Opis istniejącego 1.0.7-dev nie ulega zmianie. Strona produktu i README przechodzą na 1.0.7. Odbiór właściciela po pobraniu obrazu pozostaje do sprawdzenia.


### 28.12.2026, 23:36 CET — wykonanie jednorazowego wydania 1.0.7
Kod stabilny `134b52803fc7c7b41d9281e84415a416d5a4a645`; [CI 52397850546](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52397850546), 2444/2444 testów, 11/11 offline polityka wydania, lint, build, Chromium, pomiary oraz start AMD64/ARM64. Opublikowany manifest wersji 1.0.7 i latest: `sha256:be2ab29fd570c658a221fce205b7d564f3869e863cfbbbe623a1481df2ac3041`. Gałąź latest zachowuje historię poprzedniego wydania, main wskazuje produkcyjny kod. Wydanie DEV nie zostało zmienione. Właściciel ma blok w bloki.md i listę odbiorową w lista_odbiorowa.md; faktyczne odtworzenie w homelabie przez właściciela pozostaje odrębne. W witrynie: aktualna treść 1.0.7 oraz rzeczywiste zrzuty na syntetycznej instancji z tego kodu (języki EN/PL, pięć natywnych motywów desktop/mobile, Classic w galerii dokumentacji, ustawienia, Caddy, zakładki, powiadomienia i widoczność sekcji). Publikację strony należy zweryfikować osobno.


28.12.2026, 23:38 CET: właściciel potwierdził pobranie obrazu 1.0.7 z GHCR i poprawne uruchomienie na własnym środowisku; pozostały odbiór, zwłaszcza informacja aktualizatora, wymaga odrębnego potwierdzenia. Strona produktu: pierwsza kompilacja lokalizacji zrzutów wykryła błąd zakresu zmiennej w szablonie porównania (52400582814); poprawiono wyłącznie statyczny szablon. [Pages 52400873065](https://github.com/spdpcbuild-dev/spdpage/actions/runs/52400873065) success, opublikowany commit `4a37a22cc7414417fb50d4eaed91bf09a0692c2b`. 40 rzeczywistych zrzutów z syntetycznej instancji stabilnej obejmuje EN/PL, pięć natywnych motywów desktop/mobile, Classic w dokumentacji, pięć nowości i trzy podstawowe funkcje. Zmiany dokumentacji/witryny bez zmiany kodu obrazu i tagu wydania 1.0.7.

28.12.2026, 23:41 CET: właściciel potwierdził na działającej witrynie dopasowanie języka interfejsu na zrzutach do wybranego języka strony („zmiana zrzutów po zmianie języka by się matchowały”). Odbiór lokalizacji zrzutów potwierdzony przez właściciela. Build strony opublikował 50 podstron; mechanizm motywów przełącza właściwe pary zrzutów desktop/mobile według identyfikatora motywu oraz języka (zweryfikowana implementacja i komplet plików). Nie odnotowano odrębnego ręcznego przeklikania wszystkich motywów na opublikowanej stronie.


### 29.12.2026 14:22 CET — planned 1.0.7 hotfix / planowany hotfix 1.0.7

**EN:** In Settings → Household pages, the “Add page” action touches the last household page card (owner example: a HOME list row), visually merging with it. Add a consistent visible vertical gap and retain clear button contrast, border, keyboard focus and hover. Verify all built-in themes, floating and docked settings modes, mobile and desktop, both empty and populated page lists. Owner requests a hotfix with a verified updated Docker image later; documentation only now. Do not change unrelated layout or publish/rebuild the image until the owner requests implementation.

**PL:** W Ustawienia → Strony dla domowników przycisk „Dodaj stronę” styka się z ostatnią kartą strony (przykład właściciela: wiersz HOME) i wizualnie zlewa się z nią. Dodać spójny widoczny odstęp pionowy oraz zachować czytelny kontrast, obrys i stan hover/focus klawiatury. Zweryfikować wszystkie natywne motywy, pływające i zakotwiczone ustawienia, telefon i komputer oraz pustą i zapełnioną listę. Właściciel zleca na później hotfix ze zweryfikowanym zaktualizowanym obrazem Docker. Teraz wyłącznie dokumentacja; bez zmiany innych elementów i bez publikacji/budowy obrazu do polecenia wdrożenia.


**EN — same hotfix, 14:23 CET:** Settings → Configuration files: the YAML/code editor currently has a fixed-height area despite available panel space. Automatically size it to fill the usable remaining width/height of the current settings window, react to resizing, maximize and viewport changes, and use the same behavior in docked-left/right settings. Keep the file selector, help text, save/status and window controls reachable; scroll code internally without overflowing the panel. Preserve secret masking and existing editing behavior. Verify both themes, wide/narrow desktop and mobile, floating and docked modes. Bundle with the household Add page spacing correction in the same future hotfix and updated verified Docker image; documentation only now.

**PL — ten sam hotfix, 14:23 CET:** Ustawienia → Pliki konfiguracji: pole edytora YAML/kodu ma stałą wysokość mimo wolnego miejsca w panelu. Automatycznie dopasować je do pozostałej dostępnej szerokości i wysokości bieżącego okna ustawień, reagować na zmianę rozmiaru, maksymalizację i viewport; identyczne zachowanie przy zakotwiczeniu po lewej/prawej krawędzi. Selektor pliku, podpowiedzi, zapis/status i kontrolki okna pozostają dostępne; przewijanie kodu wewnątrz bez wychodzenia poza panel. Zachować maskowanie sekretów i obecne działanie edycji. Sprawdzić motywy, szeroki/wąski desktop, telefon, okno pływające i zakotwiczone. Połączyć z odstępem „Dodaj stronę” w jednym przyszłym hotfixie i zweryfikowanym zaktualizowanym obrazie Docker. Teraz wyłącznie dokumentacja.


### 29.12.2026 — Planned: SPDorchestrator dashboard widget (Homepage / SPDpage) / Planowany widget SPDorchestrator

**EN — planned only, no code or deployment yet.** Implement a shared, versioned, read-only status API in SPDorchestrator, proposed `GET /api/v1/widget/summary`. Expose orchestration state rather than Docker inventory totals (the dashboard already has inventory widgets): scanner state (running/paused/stale, last successful scan), enabled integrations and their genuine check status (CaddyUI, Checkmk, later Uptime Kuma and others), current pending operations, unresolved errors/review notices, and last confirmed provisioning/deprovisioning timestamps where supported. Do not equate an enabled integration or created host with confirmed monitoring. Exclude credentials, host/container identifiers, addresses, configuration and raw log payloads from default summary. Provide a dedicated optional widget token in Settings, generate/rotate/revoke per client, store a hash, verify server-side with scoped read-only authorization, rate-limit and preserve secret masking. No admin session or write capabilities; no public exposure requirement.

1. SPDorchestrator dev: define documented stable JSON schema, safe aggregate/status semantics, authenticated endpoint, token GUI, error/stale behaviour, automated API/security tests and real container smoke.
2. Standard Homepage: provide a ready-to-copy `customapi` service widget example using GET, mapped fields and custom auth header, with optional information/header variant and link to SPDorchestrator. Use placeholders and secrets via the dashboard's existing mechanism; no fork required. Official documentation: https://gethomepage.dev/widgets/services/customapi/ and https://gethomepage.dev/widgets/info/customapi/.
3. SPDpage dev: add a native SPDorchestrator service widget selectable from existing widget settings, with URL/token fields, connection test, icon and configurable displayed fields. Default compact set: scanner status, integration status, pending/review count, last successful scan. Do not duplicate host/container inventory counts. Optional fields: integrations by selection, last scan, confirmed operations and errors. Support loading, unauthorized/revoked key, unavailable/stale, paused and empty states, accessible labels and link to the app. Integrate with existing theme, light/dark, responsive layout and all supported UI locales; EN/PL docs and product screenshots paired where applicable. No automatic creation of SPDpage bookmarks or configuration writes from SPDorchestrator; user adds/configures the widget. 
4. Acceptance: no credentials in browser output/logs/JSON; revoked token denied, GET only, exact verified operation and review counts, no misleading green status from unknown data, no mutation on repeated refresh, both Homepage and SPDpage real browser tests, responsive and bilingual documentation. No release/version bump until this separate package is approved, tested and ready; do not bundle into the current corrective hotfix or current Checkmk acceptance.

**PL — wyłącznie plan, bez kodu i wdrożenia.** W SPDorchestrator dodać wspólne, wersjonowane API statusu tylko do odczytu, proponowane `GET /api/v1/widget/summary`. Udostępnić stan orkiestracji zamiast liczników inwentarza Docker (dashboard ma już inne widgety): stan skanera (praca/pauza/nieaktualne dane, ostatni udany skan), aktywne integracje i ich rzeczywisty stan sprawdzenia (CaddyUI, Checkmk, później Uptime Kuma i kolejne), oczekujące operacje, nierozwiązane błędy/powiadomienia i daty ostatniego potwierdzonego provisioningu/deprovisioningu, o ile dostępne. Włączona integracja lub utworzony host nie oznacza potwierdzonego monitoringu. Domyślna odpowiedź bez danych dostępowych, identyfikatorów hostów/kontenerów, adresów, konfiguracji i surowych logów. Dedykowany opcjonalny token widgetu w ustawieniach, generowanie/rotacja/unieważnianie dla każdego klienta, hash po stronie serwera, uprawnienie wyłącznie do odczytu, ograniczenie liczby zapytań i maskowanie sekretów. Bez sesji administratora, zapisu i wymogu publicznego wystawiania API.

1. SPDorchestrator dev: stabilny udokumentowany schemat JSON, bezpieczna semantyka liczników i statusów, uwierzytelniony endpoint, GUI tokena, obsługa błędu i nieaktualnych danych, testy API/bezpieczeństwa i smoke kontenera.
2. Oryginalny Homepage: gotowy fragment YAML `customapi` dla widgetu usługi (GET, mapowanie pól, nagłówek uwierzytelnienia), opcjonalnie widget informacyjny w nagłówku i link do aplikacji. Placeholdery i mechanizm sekretów dashboardu, bez konieczności modyfikacji Homepage. Dokumentacja: https://gethomepage.dev/widgets/services/customapi/ oraz https://gethomepage.dev/widgets/info/customapi/.
3. SPDpage dev: natywny widget usługi SPDorchestrator, wybierany z istniejących ustawień widgetów, URL/token, test połączenia, ikona i wybór wyświetlanych pól. Domyślnie kompaktowo: stan skanera, stan integracji, liczba oczekujących/wymagających uwagi, ostatni udany skan. Bez powielania liczników hostów i kontenerów. Opcjonalnie wybrane integracje, ostatni skan, potwierdzone operacje i błędy. Stany ładowania, brak uprawnień/unieważniony klucz, niedostępność, nieświeże dane, pauza i brak danych, dostępne etykiety, link do aplikacji. Dopasowanie do natywnych motywów, trybów jasnego/ciemnego, urządzeń i wszystkich obsługiwanych języków GUI; dokumentacja EN/PL oraz sparowane zrzuty na stronie produktu, jeśli dotyczy. SPDorchestrator nie dodaje automatycznie zakładek ani nie zapisuje konfiguracji SPDpage; użytkownik sam dodaje i konfiguruje widget.
4. Odbiór: bez sekretów w przeglądarce/logach/JSON, cofnięty token odrzucony, tylko GET, zgodność liczników operacji i powiadomień, brak fałszywie zielonego statusu przy nieznanym stanie, odświeżanie bez zmian konfiguracji, rzeczywiste testy obu dashboardów, responsywność i dokumentacja dwujęzyczna. Osobny pakiet po zatwierdzeniu zakresu i testach, bez podbijania wersji teraz; nie łączyć z aktualnym hotfixem ani odbiorem Checkmk.
