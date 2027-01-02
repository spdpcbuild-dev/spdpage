# Specialist widget gallery / Galeria widgetów specjalistycznych

## English

Preparation only. Twelve additional native comparisons: Azure DevOps, Calibre-Web, Channels DVR, ESPHome, GitLab, mailcow, OctoPrint, BookLore, HDHomeRun, Karakeep, Linkwarden and Mastodon. The capture harness renders the real compact SPDpage and Homepage components with deterministic, fictional response bodies at the widget proxy boundary, and the actual SPDpage metric-history provider. No live services, credentials or personal data; the displayed histories illustrate three readings taken 30 seconds apart, not stored historical data. Existing component and proxy contracts were audited; selectable series are a subset, not the complete widget configuration.

- 48 SPDpage expanded, 48 SPDpage standard, 48 Homepage standard: EN/PL × dark/light in each.
- 32 selected series per expanded scene, each with three observations: 384 rendered chart points across the four scenes. 368 native value/label checks, all centered, numeric groups intact and no overflow; no unexpected API or page errors.
- SPDpage base `cb21bd0eae024320f7608d8e1c39fa91680e6767` plus this batch's gallery harness. The mailcow captures additionally include this batch's six-language disk-usage label correction; capture records retain exact overlay file hashes. Mailcow fixture readings were adjusted to distinguish the displayed range; the upstream comparison uses the same revised response values and its original labels. Pinned upstream v2.11.0 `97a69822f95b7ca62e8f1b1e6f551875b92433c0`.
- 59/59 native component/registry tests and 18/18 focused language/mailcow/registry tests (overlapping suites); ESLint 0 errors, two existing fixture-image warnings. Checksum manifest verified.

Reproduce from the source checkout with installed project dependencies, Chromium, Python Playwright and Pillow:

```sh
python3 scripts/widget-gallery-metrics/capture.py --fixtures scripts/widget-gallery-metrics/specialist-fixtures.json --out /tmp/specialist-expanded
python3 scripts/widget-gallery-metrics/capture.py --compact --fixtures scripts/widget-gallery-metrics/specialist-fixtures.json --out /tmp/specialist-compact
```

For Homepage, use the pinned checkout and copy the gallery harness files as described in the existing metric gallery README; pass `--upstream --icon-root /path/to/spdpage/public/spdpage/icons` and the same specialist fixture catalogue. Verify stored files with `sha256sum -c SHA256SUMS`. No release, image build or website publication.

## Polski

Wyłącznie przygotowanie. Dwanaście dodatkowych natywnych porównań: Azure DevOps, Calibre-Web, Channels DVR, ESPHome, GitLab, mailcow, OctoPrint, BookLore, HDHomeRun, Karakeep, Linkwarden i Mastodon. Renderer uruchamia rzeczywiste komponenty standardowe SPDpage i Homepage oraz natywną historię obserwacji SPDpage. Fikcyjne odpowiedzi na granicy API widgetu, bez rzeczywistych usług, danych osobowych lub uwierzytelnienia. Wykresy to trzy odczyty co 30 sekund, nie zapisana historia. Zweryfikowano kontrakty komponentów i proxy; wybrane serie są podzbiorem wszystkich opcji.

- Po 48 zrzutów SPDpage rozszerzonych, standardowych i Homepage standardowych: EN/PL × jasny/ciemny.
- 32 serie na scenę rozszerzoną, po trzy obserwacje: 384 punkty na czterech scenach. 368 kontroli licznik/etykieta, wyśrodkowanie, ciągłość liczb, brak przepełnień; wszystkie wymagane trasy, brak błędów.
- Rewizja bazowa SPDpage i przypięta rewizja Homepage podane powyżej. mailcow dodatkowo zawiera korektę etykiety zajętości dysku w sześciu językach, wraz z sumami plików w manifeście; dane testowe zmieniono tak, by zakres był czytelny, identyczne wartości w Homepage.
- 59/59 testów komponentów i rejestru oraz 18/18 testów językowych/mailcow/rejestru (częściowo wspólne). ESLint bez błędów, dwa istniejące ostrzeżenia dotyczące obrazów testowych. Sumy kontrolne zaliczone.

Odtworzenie według poleceń powyżej, a dla Homepage według instrukcji z poprzedniej galerii mierników. Bez publikacji, budowy obrazu czy wdrożenia.
