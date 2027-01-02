# Pre-publication gallery — batch 3 / Galeria przed publikacją — partia 3

## English

The third gallery batch uses SPDpage source commit `2c70b4bd44cd9f5d996cc9410612e9a37b34aa19` (source archive SHA-256 `4829b4688015b38e9309da288854f00c9ae3cc6753c2208cc6e09b4cbc7a6652`) and the project's pinned Homepage v2.11.0. Batch 1 remains the default; batch 2 and its existing captured artifacts remain unchanged. The new `--batch 3` option selects eight widgets the owner previously reviewed.

| Widget | Examples visible in the selected native UI |
|---|---|
| HBM | Seven configurable compact counters plus native observed history for successful and failed operations (one observed fixture sample per chart). Homepage v2.11.0 has **no native HBM widget**; only SPDpage captures are included. No bundled HBM icon exists in this snapshot; the header deliberately has no substitute logo. |
| qBittorrent | Five configurable counters in native order, active/waiting download progress, speed/ETA and recently finished downloads. |
| Sonarr | Wanted/missing/queued/series, download states, progress and upcoming episodes. |
| Radarr | Wanted/missing/queued/movies, download progress and forthcoming releases. |
| Lidarr | Wanted/missing/queued/artists, download progress and upcoming albums. |
| Seerr | Request counters including opted-in issues, pending approvals and latest requests with fixture users. |
| Speedtest Tracker | Current downstream/upstream/ping, three latest results with server, dates, status, loss and failed-result dashes. |
| PeaNUT | Input/output volts, load and output power W; battery, runtime, device status, frequencies, model and two independently enabled live charts. Each shows one real observed fixture response, not an invented historical line. |

Capture the native components for EN/PL × dark/light: 32 SPDpage images and 28 original Homepage images (seven matching native widgets). Both variants are fed identical compact data and the clock is fixed at 2027-01-01 12:00 UTC. SPDpage's genuine Nebula/Glass themes and Homepage's native slate are applied. The harness mounts the actual compact and extended components with production style sheets and translations; each card explicitly says “Fixture data” or “Dane testowe”. No external services or private credentials are contacted. Fictional media titles have the native initial-letter placeholders instead of invented poster artwork. One extra set captures Speedtest Tracker at 390px mobile viewport with the native view and a single-column capture surface.

The original Homepage helper `withWidgetFields` caps fields at four, so the fifth Seerr issue count is intentionally not fetched in its comparison. SPDpage reads and displays it. The original qBittorrent widget likewise only shows its selected first four fields, while SPDpage displays the fifth. Comparison is strictly for these specific native widgets, not all configurable/custom widgets available to either product. As a visual QA finding, qBittorrent displays 57% for fixture fraction 0.58 because its existing text renderer floors a floating-point percentage; the bar reflects the supplied fraction. No product logic is changed here.

### Reproduce

Follow the dependency/browser setup described in `WIDGET-GALLERY-PREP.md`. Use new empty destination directories and never overwrite validated first/second-batch captures. From SPDpage:

```sh
python3 scripts/widget-gallery.py --components --batch 3 . --out /tmp/spdpage-gallery-batch3
python3 scripts/widget-gallery.py --components --batch 3 --mobile-widget speedtest . --out /tmp/spdpage-mobile-batch3
```

For Homepage, use the same pinned `v2.11.0` scratch checkout and harness copy described in the first gallery documentation. Seven of the eight original Homepage compact components exist in that tag; the harness omits HBM before mounting any cards. Copy the updated harness into the scratch checkout and run:

```sh
python3 "$SPD/scripts/widget-gallery.py" --components --upstream --batch 3 --icon-root "$SPD/public/spdpage/icons" "$HP" --port 3996 --out /tmp/homepage-gallery-batch3
```

Seventeen targeted widget/reader/view test files (82 tests) passed. This is native selected-component QA with fixture responses, not a full dashboard/editor test or proof of a real upstream deployment, API permission behavior, every optional state, or actual history collection over time. The mobile extra demonstrates one widget only. No product website files, GitHub branches or container image are updated by this harness. Store these captures separately from prior batches and review before publishing any future `/homepage` comparison.

## Polski

Trzecia partia korzysta ze źródeł SPDpage w commicie `2c70b4bd44cd9f5d996cc9410612e9a37b34aa19` (SHA-256 archiwum podano powyżej) i przypiętej wersji Homepage v2.11.0. Pierwsza partia pozostaje domyślna, druga i jej zrzuty pozostają bez zmian. Opcjonalny przełącznik `--batch 3` wybiera osiem wcześniej zaakceptowanych widgetów.

| Widget | Pokazane elementy rzeczywistego interfejsu |
|---|---|
| HBM | Siedem konfigurowalnych liczników i natywna historia obserwowanych powodzeń oraz błędów (po jednym zaobserwowanym pomiarze testowym na wykres). Homepage v2.11.0 **nie ma natywnego widgetu HBM**; zapisujemy tylko SPDpage. Brak ikony w paczce tej wersji, dlatego pozostawiono miejsce bez zamiennika. |
| qBittorrent | Pięć liczników w natywnej kolejności, pobieranie aktywne/oczekujące, postęp, prędkość/ETA i ostatnio ukończone. |
| Sonarr | Oczekujące/brakujące/kolejka/serie, postęp, stan i nadchodzące odcinki. |
| Radarr | Oczekujące/brakujące/kolejka/filmy, postęp i nadchodzące premiery. |
| Lidarr | Oczekujące/brakujące/kolejka/artyści, postęp i nadchodzące albumy. |
| Seerr | Liczniki próśb wraz z włączonymi problemami, oczekujące zgody i ostatnie prośby fikcyjnych użytkowników. |
| Speedtest Tracker | Bieżące pobieranie/wysyłanie/ping, trzy ostatnie wyniki z serwerem, datą, stanem, utratą pakietów i kreskami dla nieudanej próby. |
| PeaNUT | Napięcie wejściowe/wyjściowe, obciążenie i moc oddawana w W; akumulator, czas pracy, stan, częstotliwości, model i dwa niezależnie włączone wykresy. Każdy przedstawia jedną rzeczywiście zaobserwowaną odpowiedź testową, nie fikcyjną historię. |

Rzeczywiste zrzuty komponentów dla EN/PL × jasny/ciemny: 32 SPDpage i 28 oryginalnego Homepage (siedem odpowiadających natywnych widgetów). Obie wersje otrzymują identyczne dane kompaktowe, a zegar jest zamrożony na 1 stycznia 2027, godz. 12 UTC. Wykorzystano natywne motywy Nebula/Glass SPDpage oraz slate Homepage. Harness uruchamia rzeczywiste komponenty kompaktowe i rozszerzone, produkcyjny CSS i tłumaczenia; każda karta jest oznaczona „Fixture data” lub „Dane testowe”. Bez połączeń z usługami i prywatnych danych logowania. Fikcyjne tytuły multimediów wykorzystują natywne zastępcze inicjały zamiast wymyślonych okładek. Dodatkowy komplet przedstawia Speedtest Tracker na ekranie 390 px, w natywnym widoku i jednokolumnowej siatce zrzutów.

Natywne `withWidgetFields` w Homepage ogranicza wybór do czterech pól, więc piąty licznik problemów Seerr nie jest tam odpytywany. SPDpage go odczytuje i wyświetla. Tak samo oryginalny qBittorrent pokazuje pierwsze cztery pola, zaś SPDpage również piąte. Porównanie dotyczy tych konkretnych widgetów, nie wszystkich możliwych konfiguracji lub widgetów własnych. Uwaga z testu wizualnego: qBittorrent pokazuje 57% dla ułamka 0,58, ponieważ istniejący renderer zaokrągla zmiennoprzecinkowy procent w dół; pasek przedstawia przekazaną wartość. Nie modyfikujemy tutaj logiki produktu.

Odtworzenie według poleceń powyżej, w nowych pustych katalogach, z zachowaniem obu poprzednich partii. Siedemnaście plików testów widgetów, readerów i widoków, razem 82 testy, zaliczone. To test wybranych natywnych komponentów z danymi testowymi, nie całego dashboardu/edytora, rzeczywistych wdrożeń/uprawnień API, wszystkich dodatkowych stanów czy rzeczywistej historii odczytów. Wariant mobilny pokazuje jeden widget. Harness nie modyfikuje plików witryn produktowych, gałęzi GitHub ani obrazów kontenerów. Trzeci komplet należy zapisać osobno i zweryfikować przed ewentualną przyszłą publikacją porównania `/homepage`.

### Separate corrected qBittorrent rerender / Osobny ponowny zrzut qBittorrent po poprawce

EN: The owner of the prep branch corrected the integer display in prep commit `be301e3c97d082454b490fa14c4ced7e9baf380c`. The separate four `qbittorrent` captures use the same frozen fixture and the original source snapshot plus **only** that exact corrected `src/spdpage/extended/index.jsx`, verified by diff. The text correctly reads 58%; the screenshots from the original batch remain separately identifiable and unmodified. To regenerate from the corrected prep source use `--batch 3 --widget qbittorrent` in a fresh output directory. This is a gallery rerender, not a deployment or application patch from the gallery author.

PL: Właściciel gałęzi przygotowawczej poprawił zaokrąglanie w commicie prep `be301e3c97d082454b490fa14c4ced7e9baf380c`. Cztery osobne zrzuty `qbittorrent` korzystają z tych samych zamrożonych danych oraz pierwotnego źródła z **wyłącznie** tą dokładną poprawką pliku `src/spdpage/extended/index.jsx`, potwierdzoną porównaniem. Tekst poprawnie pokazuje 58%; pierwotne zrzuty są zachowane i osobno oznaczone. Ponowne odtworzenie w poprawionym prep: `--batch 3 --widget qbittorrent` do nowego katalogu. Jest to ponowny zrzut galerii, nie wdrożenie ani zmiana aplikacji przez autora galerii.

Validation / Weryfikacja: 32/32 SPDpage (21 expected fixture requests / oczekiwanych tras), 28/28 Homepage (14), 4/4 mobile (2), 4/4 corrected qBittorrent (1). Every final run has zero unexpected fixture routes and zero browser page errors; all WebP dimensions and manifests verified. / Wszystkie końcowe sesje: brak nieoczekiwanych tras i błędów przeglądarki; wymiary oraz manifesty WebP zweryfikowane. Both earlier artifact checksum manifests remain unchanged and verified / Sumy obu wcześniejszych kompletów zweryfikowane bez zmian.

Saved fixture images/manifests: [gallery-prep/2027-01-01-batch3](gallery-prep/2027-01-01-batch3/); corrected qBittorrent-only captures remain separately identified in qbittorrent-be301e3. / Zapisane zrzuty i manifesty: [gallery-prep/2027-01-01-batch3](gallery-prep/2027-01-01-batch3/); skorygowane zrzuty qBittorrent w osobnym katalogu. No live website publication. / Bez publikacji witryny.
