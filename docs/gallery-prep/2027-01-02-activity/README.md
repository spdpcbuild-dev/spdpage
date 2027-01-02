# Activity and service widget gallery / Galeria widgetów usług i aktywności

## English

Preparation only. Fifteen additional native comparisons: Dispatcharr, Minecraft, Ombi, Sportarr, Suwayomi, Tracearr, Trilium, UniFi Drive, Vikunja, xTeVe, LubeLogger, SparkyFitness, Wallos, Your Spotify and Ghostfolio. The harness renders actual native widget components and SPDpage metric-history provider using deterministic, fictional aggregate response bodies at the widget proxy boundary. Every selected series has three observations 30 seconds apart. No persisted history, live services, credentials or private account data. All five privacy-sensitive widget types explicitly select their individual charts in the test configuration; extended mode alone is not consent.

- 60 SPDpage extended, 60 standard and 60 pinned Homepage standard captures; EN/PL × dark/light in each.
- 41 chosen chart series per expanded scene, 492 rendered points over four scenes; 424 native counter alignment/fit/grouping checks. All expected routes, no unexpected or browser errors.
- SPDpage base `9ecd546f9f878466baee0f715ba75fdd53d7adca` plus this batch's gallery harness. Pinned upstream v2.11.0 `97a69822f95b7ca62e8f1b1e6f551875b92433c0`. Dispatcharr and Tracearr use their respective actual upstream/filtered proxy shapes for matching aggregate values; SparkyFitness upstream uses its native default fields (its unmodified translated labels are not stable field IDs). UniFi Drive fixture uses the actual `fullyOperational` status enum in both providers.
- 114/114 focused component/proxy/registry tests, 39 test files. ESLint zero errors (two existing fixture-image warnings). All checksum and index validations passed.

Reproduce with installed dependencies, Python Playwright, Pillow and Chromium:

```sh
python3 scripts/widget-gallery-metrics/capture.py --fixtures scripts/widget-gallery-metrics/activity-fixtures.json --out /tmp/activity-expanded
python3 scripts/widget-gallery-metrics/capture.py --compact --fixtures scripts/widget-gallery-metrics/activity-fixtures.json --out /tmp/activity-compact
```

For Homepage use the pinned checkout and copy the gallery harness files as described in the existing metric gallery README; pass `--upstream --icon-root /path/to/spdpage/public/spdpage/icons` and the same activity fixture catalogue. The checksum manifest describes stored screenshots; use `sha256sum -c SHA256SUMS`. No release/image/site publication.

## Polski

Wyłącznie przygotowanie. Piętnaście kolejnych natywnych porównań: Dispatcharr, Minecraft, Ombi, Sportarr, Suwayomi, Tracearr, Trilium, UniFi Drive, Vikunja, xTeVe, LubeLogger, SparkyFitness, Wallos, Your Spotify i Ghostfolio. Rzeczywiste komponenty widgetów i natywny mechanizm obserwacji SPDpage, deterministyczne fikcyjne dane zbiorcze na granicy API. Każda wybrana seria zawiera trzy odczyty co 30 sekund, bez zapisanej historii, rzeczywistych usług, kont lub danych prywatnych. Dla pięciu typów z danymi wrażliwymi każdy wykres włączono indywidualnie w konfiguracji testowej; sam tryb rozszerzony nie wyraża zgody.

- Po 60 zrzutów SPDpage rozszerzonych, standardowych i Homepage standardowych; EN/PL oraz jasny/ciemny.
- 41 serii w scenie rozszerzonej, 492 punkty w czterech scenach; 424 kontrole wyśrodkowania, dopasowania i ciągłości liczb. Wszystkie wymagane trasy, brak błędów.
- Rewizje bazowe podano wyżej; Dispatcharr i Tracearr używają poprawnych kształtów odpowiedzi dla obu wersji z tymi samymi wartościami zbiorczymi. SparkyFitness w Homepage ma domyślne pola (przetłumaczone etykiety oryginału nie są stabilnymi identyfikatorami). UniFi Drive z rzeczywistym stanem `fullyOperational`.
- 114/114 testów celowanych, 39 plików. ESLint bez błędów, dwa istniejące ostrzeżenia dotyczące obrazów w rendererze. Sumy kontrolne i indeks zaliczone.

Odtworzenie według poleceń powyżej, a dla Homepage według instrukcji z poprzedniej galerii mierników. Bez publikacji, budowy obrazu czy wdrożenia.
