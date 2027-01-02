# Pre-publication gallery — batch 2 / Galeria przed publikacją — partia 2

## English

The second batch uses SPDpage source commit `58cbd6c0a89038a94c2c00d44967f05f447d4300` (source archive SHA-256 `63091e00691fb0a971c99dab7781cc6235ab4860492f06f278a6ee95613bbe48`) and the project's pinned Homepage v2.11.0. The first gallery batch and its capture artifacts are unchanged. The optional `--batch 2` switch selects a separate fixture set and eight additional widgets, without replacing the existing default (`--batch 1`).

| Widget | Examples visible in the selected native UI |
|---|---|
| TrueNAS | Compact system load/uptime/alerts; version-2 disk model, type and capacity. The native expanded reader uses the fixed `disks` compact-proxy mapping, not the normalized `/extended` path. |
| Komga | Library totals and unavailable libraries; fictional library names and recent book/series examples explicitly opted in. |
| RomM | Game/platform/size totals; anonymous platform rows, firmware and game counts. |
| UptimeRobot | Anonymous monitors with 1/7/30-day availability, one five-point response-time chart and an explicit no-reading chart state for the second monitor. |
| Komodo | Server, stack and container state counts, anonymous bounded server/stack lists. |
| CrowdSec | Returned 24h alerts, zero simulated alerts, event count and known public scenario identifiers; no addresses or secrets. |
| OpenDTU | Inverter output, yield, power limit and age; an offline inverter has no invented instantaneous readings. No bundled application icon exists in this snapshot, so the fixture leaves the icon blank. |
| Spoolman | Remaining weight/length/percentage, explicit zeroes, opted-in material and last use. |

Each app has a real native component capture for EN/PL × dark/light: 32 SPDpage and 32 original Homepage screenshots. Both render the identical compact fixtures, at 664px width with the browser clock fixed at 2027-01-01 12:00 UTC. SPDpage's genuine Nebula/Glass themes and Homepage's native slate are applied. The harness mounts the actual compact and extended components with production style sheets and translations; it uses only read fixture responses, not actual external services. The comparison concerns these specific native widgets, not all features of either product. Long labels may wrap or truncate according to each native widget's existing layout.

Final run: 32/32 and 20 observed fixture requests in SPDpage, 32/32 and 12 in Homepage, no unknown routes or browser errors; all WebP files opened and validated. Nine targeted reader/view test files (43 tests) passed. This is not a full dashboard/editor test or proof of a real upstream deployment, API permission behavior, every optional state, or mobile responsiveness. The OpenDTU icon absence and the missing second UptimeRobot chart are intentional, not fabricated content.

### Reproduce

Follow the dependency/browser setup described in `WIDGET-GALLERY-PREP.md`. Use new empty destination directories and never overwrite validated batch 1 files. For SPDpage:

```sh
python3 scripts/widget-gallery.py --components --batch 2 . --out /tmp/spdpage-gallery-batch2
```

For Homepage, use the same pinned `v2.11.0` scratch checkout and harness copy described in the first gallery documentation. All eight original Homepage compact components exist in that tag. Copy the updated harness into the scratch checkout and run:

```sh
python3 "$SPD/scripts/widget-gallery.py" --components --upstream --batch 2 --icon-root "$SPD/public/spdpage/icons" "$HP" --port 3996 --out /tmp/homepage-gallery-batch2
```

No product website files, GitHub branches or container image are updated by the harness. Store the new paired captures separately from the first batch and review before publishing any future `/homepage` comparison.

## Polski

Druga partia korzysta ze źródeł SPDpage w commicie `58cbd6c0a89038a94c2c00d44967f05f447d4300` (SHA-256 archiwum podano powyżej) i przypiętej wersji Homepage v2.11.0. Pierwszej galerii i jej zrzutów nie zmieniamy. Opcjonalny przełącznik `--batch 2` wybiera osobne dane testowe i osiem nowych widgetów; wcześniejszy zestaw pozostaje domyślny (`--batch 1`).

| Widget | Pokazane elementy rzeczywistego interfejsu |
|---|---|
| TrueNAS | Obciążenie, uptime, alerty oraz model, typ i pojemność dysków dla wersji 2. Rozszerzenie odczytuje stałe mapowanie proxy `disks`, a nie `/extended`. |
| Komga | Biblioteki i niedostępne biblioteki; jawnie włączone fikcyjne nazwy, ostatnio dodane serie i książki. |
| RomM | Liczniki platform, gier i rozmiarów; anonimowe platformy, pliki firmware i liczba gier. |
| UptimeRobot | Anonimowe monitory z dostępnością 1/7/30 dni, wykres pięciu pomiarów i jawny brak odczytów drugiego monitora. |
| Komodo | Liczniki stanów serwerów, stacków i kontenerów, anonimowe ograniczone listy. |
| CrowdSec | Alerty z 24 godzin, rzeczywiste zero symulowanych alertów, liczba zdarzeń i znane publiczne scenariusze; bez adresów i sekretów. |
| OpenDTU | Moc, energia, ograniczenie mocy i wiek odczytu; brak fikcyjnych danych chwilowych falownika offline. W tej wersji nie ma ikony w paczce, więc pozostawiono puste miejsce. |
| Spoolman | Pozostała masa/długość/procent, rzeczywiste zero, opcjonalny materiał i ostatnie użycie. |

Każda aplikacja ma prawdziwe zrzuty komponentów dla EN/PL × jasny/ciemny: 32 obrazy SPDpage i 32 obrazy oryginalnego Homepage. Obie wersje otrzymują identyczne dane kompaktowe, szerokość 664 px i czas zamrożony na 1 stycznia 2027, godz. 12 UTC. Wykorzystano natywne motywy Nebula/Glass SPDpage oraz slate Homepage. Harness uruchamia rzeczywiste komponenty kompaktowe i rozszerzone, produkcyjny CSS i tłumaczenia; odpowiedzi są fikcyjne i tylko do odczytu, bez połączenia z rzeczywistymi usługami. Porównanie dotyczy konkretnych widgetów natywnych, a nie wszystkich funkcji obu produktów. Długie opisy są zawijane lub skracane zgodnie z rzeczywistym układem.

Wynik końcowy: 32/32 i 20 zaobserwowanych zapytań SPDpage, 32/32 i 12 Homepage, żadnych nieobsługiwanych tras ani błędów przeglądarki; wszystkie WebP otwarto i zweryfikowano. Dziewięć plików testów readerów i widoków, razem 43 testy, zaliczone. Nie jest to test pełnego dashboardu/edytora, rzeczywistych wdrożeń/uprawnień API, wszystkich dodatkowych stanów ani mobilnego układu. Brak ikony OpenDTU i brak odczytów na drugim wykresie UptimeRobot są jawne, a nie uzupełniane fikcyjną zawartością.

Odtworzenie według poleceń powyżej: używać nowych pustych katalogów wyjściowych, zachowując pierwszą partię. Harness nie modyfikuje plików witryn produktowych, gałęzi GitHub ani obrazów kontenerów. Druga partia ma być zapisana oddzielnie i zweryfikowana przed ewentualną przyszłą publikacją porównania `/homepage`.

Saved paired fixture images and capture manifests: [gallery-prep/2027-01-01-batch2](gallery-prep/2027-01-01-batch2/). / Sparowane zrzuty i manifesty testowe: [gallery-prep/2027-01-01-batch2](gallery-prep/2027-01-01-batch2/). Outside the product website; awaiting review. / Poza witryną produktową, do odbioru.
