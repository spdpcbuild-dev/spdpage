# Pre-publication widget gallery and Homepage comparison

## English

Prepared against SPDpage commit `77387ae3de169abfbc4256bcb18e25c8a505e006` (1.0.8-dev). This is an offline, fixture-backed visual test, not a deployment or a claim that the eight upstream services were contacted. The capture surface mounts the real compact and extended React components with production stylesheet, theme files, locale JSON, i18next formatters, SWR data hooks and SPDpage's icon contrast lookup. Its enclosing capture grid and card header are a minimal fixture shell. No post-processing of card screenshots is performed except encoding each browser screenshot as WebP. Data are fictional; each card explicitly says “Fixture data” or “Dane testowe”.

| Widget | Extended content illustrated |
|---|---|
| Backrest | Plans, statuses, repository snapshot/protected-byte summary, recent operation |
| Duplicati | Jobs, running and notification counts, last/next times, stored size |
| Pi-hole 6 | DNS summary, query types, two sampled time intervals |
| Technitium | DNS query breakdown, actual zero blocked, two sampled time intervals |
| Traefik | Protocol/HTTP counters, anonymous routers and services, TLS/status |
| Nginx Proxy Manager | Anonymous proxy-host states, TLS flags, certificate expiry dates |
| NetBird | Anonymous peer list, online/offline and login expiry |
| Grafana | Inventory counts, alerts by state, anonymous alert list and start timestamp |

Each widget is captured in English/Polish and native Nebula (dark)/Glass (light) themes, at 664px card width on a 1440px viewport. Relative timestamps use a fixed browser clock at 2027-01-01 12:00 UTC. No passwords, live hosts or personal data are captured. Long Polish labels or notes can be ellipsized by the native two-column layout; wider tiles are an appropriate next regression check.

### Reproduce

Run in the SPDpage checkout with the usual pinned project dependencies installed (`pnpm install --frozen-lockfile`). The lightweight harness uses Vite through the project's existing Vitest dependency; no package version or lockfile change is required. Install Playwright, Pillow and PyYAML into a Python environment, and install a compatible Chromium. Set `CHROMIUM` to its executable if the default Playwright browser is unavailable. Use a new output directory per run. Do not copy gallery artifacts into web output until reviewed.

```sh
python3 scripts/widget-gallery.py --components . --out /tmp/spdpage-gallery
```

The capture fails if an expected fixture request is absent, any unlisted widget request occurs, an expected language-specific extended heading is missing, or a browser page error occurs. `capture.json` gives the rendered card text, actual dimensions, theme classes, observed fixture routes and errors. The full-dashboard alternative also uses the production route interception pattern from `scripts/screenshots.py`:

```sh
# Existing standalone build directory (including public and .next/static).
python3 scripts/widget-gallery.py .next/standalone --out /tmp/spdpage-dashboard-gallery
# Or a local dev server, optionally --turbopack.
python3 scripts/widget-gallery.py --dev . --out /tmp/spdpage-dashboard-dev-gallery
```

The full-dashboard attempt in this execution environment aborted at initial Next compilation/navigation; it is **not** counted as a pass. The successful gallery uses native selected components, not the complete dashboard, authentication/editor flows, real HTTP upstream readers or mobile screenshots. It does not show all API error/empty/loading states, every optional field and setting, every other theme, or a live-service contract. Existing reader and view unit tests were run independently: six test files, 26 tests passed. Future work should add narrow/mobile, live integration/permissions, all optional fields, and error/empty/loading screenshots.

### Comparison against Homepage

Reference: the project pins Homepage `v2.11.0` in `HOMEPAGE_VERSION`; source obtained from <https://github.com/gethomepage/homepage/tree/v2.11.0> (source tarball SHA-256 `48015e52b70d1ae63184c9611cb00f3bf949852aed449e79f65cb9e42b8d2533`). Inspecting the eight original widget components confirms their native compact counters. The comparison only compares these particular native widgets with the added SPDpage details, not the full product or what custom user-defined widgets can achieve. Both variants use the same compact proxy fixture values. The Homepage dark/light variants use its native slate theme and the same original icon bitmaps extracted from SPDpage's bundled icon pack, for offline captures. No claim is made that custom Homepage configurations cannot show equivalent information.

To reproduce, download that exact tag into a clean scratch checkout, install its dependencies, copy the capture harness files into its untracked `scripts/widget-gallery-ui` scratch path (not to its repository), and use the upstream entrypoint instead of the SPDpage entrypoint:

```sh
SPD=/path/to/spdpage
HP=/path/to/homepage-v2.11.0
mkdir -p "$HP/scripts/widget-gallery-ui"
cp "$SPD/scripts/widget-gallery-ui/"{index.html,translation.js,vite.config.mjs} "$HP/scripts/widget-gallery-ui/"
cp "$SPD/scripts/widget-gallery-ui/main-upstream.jsx" "$HP/scripts/widget-gallery-ui/main.jsx"
python3 "$SPD/scripts/widget-gallery.py" --components --upstream --icon-root "$SPD/public/spdpage/icons" "$HP" --port 3996 --out /tmp/homepage-widget-gallery
```

Neither product website, GitHub branch nor Docker image is changed by the fixture harness. The proposed future `/homepage` page should use the paired screenshots and neutral language, and be reviewed independently before publication.

## Polski

Przygotowano na bazie commitu SPDpage `77387ae3de169abfbc4256bcb18e25c8a505e006` (1.0.8-dev). To test wizualny rzeczywistych komponentów z danymi testowymi, a nie wdrożenie ani połączenie z ośmioma aplikacjami. W przeglądarce uruchamiane są prawdziwe komponenty kompaktowe i rozszerzone, produkcyjny CSS, pliki motywów, tłumaczenia JSON, formatery i18next, hooki SWR i mechanizm kontrastu ikon SPDpage. Siatka i nagłówek karty są minimalną oprawą testową. Zrzuty kart nie są retuszowane; jedynie kodowane jako WebP. Dane są fikcyjne, oznaczone wprost „Fixture data” lub „Dane testowe”.

| Widget | Pokazane elementy rozwiniętego widoku |
|---|---|
| Backrest | Plany, status kopii, migawki i chronione dane repozytorium, ostatnia operacja |
| Duplicati | Zadania, stan działania i liczniki powiadomień, ostatni/następny termin, rozmiar danych |
| Pi-hole 6 | Podsumowanie DNS, typy zapytań i dwa przedziały czasowe |
| Technitium | Rozbicie zapytań DNS, rzeczywiste zero blokad i dwa przedziały czasowe |
| Traefik | Liczniki protokołów/HTTP, anonimowe routery i usługi, TLS/status |
| Nginx Proxy Manager | Anonimowe hosty proxy, TLS oraz daty wygaśnięcia certyfikatów |
| NetBird | Anonimowa lista urządzeń, online/offline, wygaśnięcie logowania |
| Grafana | Liczniki zasobów, stany alertów, anonimowe alerty i czas rozpoczęcia |

Każdy widget pokazany jest w EN/PL oraz w natywnych motywach Nebula (ciemny) i Glass (jasny), przy szerokości karty 664 px i przeglądarce 1440 px. Relatywne daty bazują na zamrożonym zegarze 1 stycznia 2027, godz. 12 UTC. Nie ma haseł, rzeczywistych hostów ani danych prywatnych. Długie polskie opisy mogą być skracane wielokropkiem; należy sprawdzić szersze karty w kolejnym teście.

### Odtworzenie

W repozytorium SPDpage zainstalować przypięte zależności projektu (`pnpm install --frozen-lockfile`), Python Playwright, Pillow i PyYAML oraz kompatybilnego Chromium. Vite pochodzi z istniejącej zależności Vitest; nie zmieniamy wersji ani lockfile. W razie potrzeby ustawić `CHROMIUM` na ścieżkę wykonywalną. Używać nowego katalogu wyjściowego dla każdej sesji. Polecenia powyżej nie publikują niczego.

Test kończy się błędem gdy brakuje wymaganego zapytania/oczekiwanej etykiety, występuje nieobsłużona trasa fixture albo błąd strony. `capture.json` zapisuje tekst renderowanej karty, rzeczywisty wymiar, klasę motywu oraz zaobserwowane zapytania i błędy. Próba pełnego dashboardu zakończyła się przerwaniem pierwszej kompilacji/nawigacji Next w tym środowisku; **nie** zaliczamy jej jako udanej. Udany test obejmuje natywne komponenty, nie całą stronę, autoryzację, edytor, rzeczywiste odpytywanie upstream ani wąskie ekrany. Brakuje osobnych ilustracji wszystkich stanów błędów/braku danych/ładowania, pełnej konfiguracji i pozostałych motywów. Niezależnie wykonano sześć plików testów readerów i widoków, razem 26 testów zaliczonych.

### Porównanie z Homepage

Projekt wskazuje Homepage `v2.11.0` w `HOMEPAGE_VERSION`. Pobrano źródło dokładnego tagu wskazanego wyżej, z podaną sumą archiwum. Osiem oryginalnych komponentów pokazuje liczniki kompaktowe; porównujemy wyłącznie te konkretne natywne widgety z rozszerzonymi widokami SPDpage, a nie możliwości całego Homepage ani widgetów własnych. Obie strony otrzymują identyczne fikcyjne odpowiedzi kompaktowe. Warianty Homepage wykorzystują oryginalny motyw slate i te same ikony aplikacji z paczki SPDpage w celu pracy offline. Nie twierdzimy, że własne konfiguracje Homepage nie mogłyby pokazać podobnych danych.

Instrukcja odtworzenia porównania jest wyżej. Harness nie modyfikuje witryny produktowej, gałęzi na GitHubie ani obrazu Docker. Przyszłą podstronę `/homepage` można przygotować z tych sparowanych zrzutów i neutralnego opisu po osobnym przeglądzie, bez automatycznej publikacji.

## Saved comparison assets / Zapisane zrzuty porównawcze

The paired component captures and manifests are stored in [gallery-prep/2027-01-01](gallery-prep/2027-01-01/), outside the product website. There are 32 SPDpage and 32 Homepage captures; they remain pre-publication fixtures pending review. / Sparowane zrzuty komponentów i manifesty znajdują się w [gallery-prep/2027-01-01](gallery-prep/2027-01-01/), poza witryną produktową. 32 zrzuty SPDpage i 32 Homepage pozostają ilustracjami testowymi do odbioru.

2027-01-02: 520 native fixture captures across 56 representative widgets are integrated. Earlier captures reflect their pinned source revisions, before the final dashboard refresh, Netdata host discovery, traffic shortcut and global chart settings hotfixes; affected captures must be re-rendered before public-site promotion. / 520 natywnych renderów 56 widgetów; wcześniejsze zrzuty przedstawiają przypięte wcześniejsze rewizje, przed końcowymi poprawkami GUI i wykresów. Przed promocją należy odtworzyć zmienione zrzuty.

2027-01-02, 00:33 CET: `docs/gallery-prep/index.json` inventories 532 fixture captures for 56 widget types, 516 unique platform/view/language/theme variants. Reproducible with `python3 scripts/widget-gallery-index.py --check`; preferred variant paths are draft choices, not a public release or a claim that every earlier capture depicts the current source. Refreshed 64 native metric captures and added four PeaNUT live-chart screenshots (three actual fixture API reads, four charts). Homepage reference remains pinned. / Indeks 532 renderów fixture, 56 typów widgetów i 516 unikalnych wariantów. Odświeżono 64 zrzuty metryk i dodano cztery PeaNUT na żywo z trzema odczytami. Wybór preferowanych wariantów jest przygotowawczy, nie publikacją ani akceptacją wcześniejszych rewizji.

00:35 CET: added 96 native knowledge/household captures and regenerated the canonical index: 628 captures, 64 widget types, 612 preferred variants. / Dodano 96 renderów ośmiu widgetów wiedzy i domu; indeks: 628 zrzutów, 64 typy, 612 preferowanych wariantów.

## 2027-01-02: consolidated compact layout and Netdata tabs / ujednolicenie kompaktowych kafelków

The indexed gallery now contains 668 native images, 64 widget types, and 652 preferred variants. The prepared branch incorporates dev `42e9b6b2dce853a5719738b99e3d4bc6702c4b69`; 257 targeted tests passed after integration. The new batch includes eight compact widgets and Netdata desktop/mobile host tabs, offline state, shared settings and current RX/TX. All images use fixtures, both languages and both schemes. No product website or image is published from this branch.

Skatalogowano 668 natywnych obrazów, 64 typy widgetów i 652 preferowane warianty. Po integracji aktualnych poprawek dev zaliczono 257 testów celowanych. Nowa partia obejmuje osiem kompaktowych widgetów i Netdata na desktopie/mobilnie: karty hostów, stan offline, dziedziczone ustawienia i aktualny RX/TX. Dane testowe, EN/PL oraz oba motywy. Bez publikacji obrazu lub witryny.

All five numbered native gallery batches now include standard cards: 160 compact captures, four variants per widget. Additional 128 captures in `2027-01-02-standard` use the synchronized shared layout and preserve source/fixture evidence. / Wszystkie pięć partii zawiera również 160 standardowych kafelków w czterech wariantach; 128 dodatkowych w katalogu standard z zachowaniem manifestów.

## 2027-01-02: infrastructure observations / obserwacje infrastruktury

[New native capture batch](gallery-prep/2027-01-02-infrastructure/README.md): 192 EN/PL × dark/light fixture-backed screenshots of 16 additional widgets, in SPDpage standard/extended and Homepage v2.11.0 standard. The extended harness asserts three distinct observed samples per enabled chart and no unexpected API or page errors. OPNsense cumulative WAN-byte labels now explicitly say total in all six application languages, not a transfer rate. Gallery inventory is 988 screenshots / 80 widget types / 972 preferred variants.

[Nowa partia natywna](gallery-prep/2027-01-02-infrastructure/README.md): 192 zrzuty 16 dodatkowych widgetów w EN/PL i obu motywach, SPDpage standardowy/rozszerzony oraz Homepage v2.11.0 standardowy. Test rozszerzony wymaga trzech różnych obserwacji każdego wybranego wykresu i braku nieoczekiwanych wywołań/błędów przeglądarki. Nazwy sumarycznych liczników WAN OPNsense w sześciu językach nie sugerują prędkości. Indeks: 988 zrzutów / 80 typów / 972 preferowane warianty.

## 2027-01-02: download and processing observations / pobieranie i przetwarzanie

[Native gallery batch](gallery-prep/2027-01-02-downloads/README.md): 192 captures across sixteen additional types in SPDpage standard/extended and pinned Homepage standard, both languages and themes. All expanded charts have three fixture observations; browser routes, labels and checksum manifests verified. Gallery now 1180 screenshots, 96 widget types, 1164 preferred variants. / 192 natywne rendery 16 dodatkowych typów w trzech wariantach, dwóch językach i motywach. Sprawdzono trzy obserwacje każdego wykresu, trasy, etykiety i sumy kontrolne; indeks 1180 obrazów, 96 typów, 1164 warianty.

2027-01-02 02:33 CET: Netdata prior expanded and editor captures have historical host tabs and selection; do not promote those variants. Regenerate native local-only captures following DEV 79142e7 before release. / Poprzednie zrzuty rozszerzenia i edytora Netdata przedstawiają dawny wybór hostów; odtworzyć zrzuty lokalnego Agenta przed publikacją.

02:35 CET: replaced twelve preferred Netdata captures after local-Agent-only simplification; desktop widget, settings and mobile extended in EN/PL and both themes, local-only routes and no host tabs, 83 focused tests passed. Earlier batch4 images remain historical. / Podmieniono dwanaście preferowanych zrzutów Netdata, bez wyboru hosta, dwie wersje językowe i dwa motywy; 83 testy celowane zaliczone.

02:45 CET: [native counter typography acceptance](counter-qa/2027-01-02/README.md) covers 24 widget layouts, 384 render checks, all PASS. The newly synchronized typography change affects shared compact and extended counter headers; re-render earlier preferred variants before publishing the refreshed gallery. / Wspólna typografia liczników: 384 rzeczywiste kontrole 24 układów, wszystkie zaliczone. Przed publikacją odświeżyć wcześniejsze warianty.

## 2027-01-02, 03:05 CET: counter typography refresh / odświeżenie typografii

Replaced 220 native component captures for the three user-relevant numbered batches (3, 4, 5), plus preferred qBittorrent, mobile Speedtest/Kuma, Netdata desktop/mobile, and PeaNUT live charts. Source e94015ade9d25784b3c507d3b09617d585f58a3d (synchronized global counter hotfix) plus capture-harness validation. All 992 native value/label pairs checked for centered alignment, no horizontal overflow and intact numeric strings; all expected API routes, no unexpected or browser errors. EN/PL × dark/light; four-chart, three-observation PeaNUT fixture validation preserved. Existing Homepage reference remains pinned and unchanged. Gallery inventory remains 1180 captures/96 types/1164 preferred variants; batches 1, 2 and other older SPDpage native galleries require typography refresh before promotion.

Podmieniono 220 natywnych zrzutów partii 3, 4 i 5 oraz preferowanych wariantów qBittorrent, Speedtest/Kuma mobile, Netdata desktop/mobile i PeaNUT na żywo. Sprawdzono 992 pary wartość/etykieta pod kątem wyśrodkowania, braku przepełnienia i ciągłości liczb. Wszystkie wymagane trasy, brak błędów; EN/PL w dwóch motywach, zachowany test trzech rzeczywistych odczytów PeaNUT. Referencja Homepage bez zmian. Indeks 1180/96/1164; partie 1 i 2 oraz inne wcześniejsze rendery SPDpage wymagają odświeżenia przed publikacją.

## 2027-01-02, 03:34 CET: second typography refresh / druga partia odświeżenia typografii

320 replacement native component captures, source `364179a921b99ea4fa2154ae4f3434187de2c760`: numbered batches 1–2, media, observed metrics and knowledge, standard and expanded, all four locale/theme combinations. 992 native value/label pairs verified with identical alignment, overflow and grouped-number assertions; all expected routes, no unexpected routes or browser errors. Observed-metric harness still requires three observations per enabled chart. Updated capture manifests and checksums; index unchanged (1180 images / 96 types / 1164 preferred variants). Pinned Homepage untouched. Infrastructure and download native screenshots remain historical until refreshed.

320 podmienionych natywnych zrzutów z podanej rewizji, partie 1–2, multimedia, mierniki i wiedza, widok standardowy i rozszerzony w czterech wariantach języka/motywu. 992 pary licznik/etykieta z tymi samymi asercjami wyśrodkowania, przepełnień i ciągłości liczb; wszystkie trasy, brak błędów. Każdy wybrany wykres nadal wymaga trzech obserwacji. Manifesty i sumy kontrolne zaktualizowane; indeks bez zmian (1180/96/1164). Homepage bez zmian. Zrzuty infrastruktury i pobierania pozostają historyczne do czasu odświeżenia.

## 2027-01-02, 04:04 CET: third typography refresh / trzecia partia odświeżenia

256 replacement native captures in both infrastructure and both download batches (standard and expanded) and four local-only Netdata editor images, exact source `ca06add4e9f20592236a35c6c212a84ec821c254`. Checked 920 counter pairs and three observations per enabled chart; expected routes, no unexpected or browser errors, all changed SHA256SUMS and index verified. Three refresh passes: 800 replacements (796 cards and four editors), 2904 checked pairs. All 788 preferred SPDpage variants now derive from post-typography source. Pinned Homepage remains unchanged. Older non-preferred captures are historical; no website/image publication. Total 1180/96/1164.

256 odświeżonych natywnych zrzutów obu partii infrastruktury i pobierania (standardowy i rozszerzony) oraz cztery zrzuty edytora lokalnego Netdata z podanej rewizji. 920 sprawdzonych par i trzy obserwacje każdego wykresu; wymagane trasy, brak błędów, sumy kontrolne i indeks zweryfikowane. Trzy partie: 800 podmian (796 kafelków i cztery edytora), 2904 pary. Wszystkie 788 preferowanych wariantów SPDpage po zmianie typografii; Homepage bez zmian. Starsze niepreferowane zrzuty historyczne; bez publikacji. Indeks 1180/96/1164.

## 2027-01-02, 04:34 CET: specialist observations / obserwacje specjalistyczne

[Specialist native gallery](gallery-prep/2027-01-02-specialists/README.md): 144 native fixture captures for twelve additional widget types, 32 selected charts per scene with three real fixture observations, 368 counter checks, no unexpected routes or browser errors. Six-language mailcow disk usage label clarification. The pinned Homepage counterpart retains original labels and uses the same fixture values. Index 1324 images / 108 types / 1308 variants. / 144 natywne zrzuty dwunastu kolejnych typów, 32 wykresy w scenie z trzema odczytami, 368 kontroli liczników, brak nietypowych tras/błędów. Zajętość dysku mailcow doprecyzowana w sześciu językach. Indeks 1324/108/1308. Bez publikacji.

## 2027-01-02, 05:05 CET: activity and service observations / obserwacje usług i aktywności

[Activity and service native gallery](gallery-prep/2027-01-02-activity/README.md): 180 additional native fixture captures for fifteen types, 41 selected charts per scene × three fixture observations; 424 verified counter pairs, all expected routes, no unexpected or browser errors. Five privacy-sensitive types have explicitly selected charts. 114/114 focused tests, no lint errors. Inventory 1504/123/1488. / 180 dodatkowych natywnych zrzutów 15 typów, 41 wykresów w scenie, trzy odczyty, 424 kontrole liczników; wszystkie trasy, brak błędów. Pięć typów danych wrażliwych z indywidualnie włączonymi wykresami. 114/114 testów, lint bez błędów. Indeks 1504/123/1488. Bez publikacji.

## 2027-01-02, 05:32 CET: remaining observed metrics / pozostałe obserwowane mierniki

[Remaining native metric gallery](gallery-prep/2027-01-02-final-metrics/README.md): 60 new captures in five types, 11 selected charts per scene, 132 points and 152 counter checks. Both native and pinned Homepage use their actual Docker and Unmanic response paths; all required routes, no unexpected or browser errors. 33/33 focused tests; zero lint errors. Inventory 1564/128/1548. / 60 nowych zrzutów pięciu typów, 11 serii w scenie, 132 punkty i 152 kontrole liczników. Rzeczywiste trasy Docker i Unmanic, wszystkie wymagane, brak błędów. 33/33 testów, lint bez błędów. Indeks 1564/128/1548. Bez publikacji.

## 2027-01-02, 06:08 CET: dedicated network and backup / dedykowane sieci i kopie

[Batch 6 gallery](gallery-prep/2027-01-02-batch6/README.md): 168 additional fixture screenshots for thirteen types, including twelve mobile; 412 counter and 356 row checks. Corrected shared extended-row overlap and NextDNS compact labels in six locales. Existing shared-row captures need refresh before public publication. All targeted tests and isolated index rerun pass, full concurrent run 3118/3120; documented environment exclusions unchanged. Index 1732/141/1716. / 168 zrzutów 13 typów, 12 mobilnych; 412 kontroli liczników i 356 wierszy. Poprawiono kolizje wierszy i sześć tłumaczeń NextDNS. Starsze zrzuty do odświeżenia. Testy celowane i izolowana powtórka zaliczone, równoległa regresja 3118/3120; wyłączenia środowiskowe bez zmian. Indeks 1732/141/1716. Bez publikacji.

## 2027-01-02, 06:33 CET: shared-row refresh / odświeżenie wspólnych wierszy

Replaced 196 native expanded images in numbered batches 1–5, preferred qBittorrent correction and media; verified 736 counter pairs and 648 extended rows, expected routes and no unexpected/browser errors. Index/checksums pass, source 3380f5b with row wrapping fix. Older preferred expanded cards affected by shared Rows have now been refreshed; compact, upstream, metric and unrelated mobile captures unchanged. Inventory remains 1732/141/1716. / Podmieniono 196 natywnych zrzutów partii 1–5, poprawki qBittorrent i multimediów; 736 kontroli liczników i 648 wierszy, wszystkie trasy, bez błędów. Sumy i indeks zaliczone, rewizja 3380f5b. Dotychczasowe preferowane rozszerzenia korzystające ze wspólnych wierszy po poprawce. Standard, Homepage, mierniki i pozostałe mobilne bez zmian. Indeks 1732/141/1716.

## 2027-01-02, 06:42 CET: operational telemetry / telemetria operacyjna

[Batch 7 gallery](gallery-prep/2027-01-02-batch7/README.md): 124 additional actual fixture renders for ten types, 216 counter and 308 row checks, no unexpected or browser errors. Glances contained compact value above details; isolated regression 3121/3121. Inventory 1856/151/1840. / 124 kolejne rzeczywiste rendery danych testowych 10 typów, 216 kontroli liczników i 308 wierszy, bez błędów. Kompakt Glances nad szczegółami; izolowana regresja 3121/3121. Indeks 1856/151/1840. Bez publikacji.

## 2027-01-02, 06:45 CET: remaining newly expanded types / pozostałe rozbudowane typy

[Batch 8 gallery](gallery-prep/2027-01-02-batch8/README.md): 60 native fixture renders for five additional types, 64 counter and 44 row checks; independently selected quote values verified in both languages and modes. No unexpected or browser errors, 67/67 focused tests. Final inventory 1916/156/1900; 155 of 177 catalog entries plus runtime Docker. All 139 new catalogue extensions and 16 previously explicit extended catalog types pictured; 11 old independent-list widgets and 11 deliberate extension exceptions remain outside this gallery. / 60 natywnych zrzutów pięciu typów, 64 kontrole liczników i 44 wierszy; osobno wybrane wartości notowań sprawdzone. Brak błędów, 67/67 testów. Indeks 1916/156/1900, 155/177 katalogowych oraz Docker runtime. Wszystkie 139 nowych i 16 dotychczasowych jawnych rozszerzeń w galerii; pozostaje 11 starych własnych list i 11 świadomych wyjątków. Bez publikacji.

2027-01-02 10:06 CET: synchronized DEV hotfix `c61978f` for true vertical centering of visible counter value/label groups (remove reserved label line). Chromium text-range midpoint validated within 2 CSS px for 384 native fixture layouts; baseline 1663 displaced pairs, corrected zero failures. 27 layout/component + 9 language/documentation tests passed. Existing gallery captures predate this correction; refresh native counter variants before website publication; pinned Homepage unchanged. / Zsynchronizowano hotfix DEV `c61978f`: rzeczywiste centrowanie widocznej pary wartości i etykiety w pionie, bez rezerwy pustego wiersza. 384 układy, pomiar do 2 px CSS; przed 1663 odchylenia, po brak błędów; 27 testów układu i 9 dokumentacji/języków. Przed publikacją galerii odświeżyć natywne warianty liczników; Homepage bez zmian. Wyłącznie prep.
