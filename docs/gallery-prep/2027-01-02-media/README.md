# Media widget gallery / Galeria widgetów multimedialnych

## English

Preparation only; no website publication, image build or DEV deployment. Native SPDpage components and production CSS from exact source commit `3663f2e7869b218739e08d6e3df230e995167803`. Eight widgets: Audiobookshelf, Jellystat, Kavita, Bazarr, Prowlarr, Jackett, Maintainerr and Tautulli. For each, the same deterministic fictional response shapes drive actual compact and expanded components, with EN/PL locale and dark/light themes. Theme and translation state are set in the renderer; fixture values are not live service data. Titles and indexer names are explicitly fictional, no account, client, endpoint, raw URL, token or username is present. The fixture data follows the verified existing read-only reader and compact proxy contracts; mocks sit at the UI boundary, so this is not a live authentication or service compatibility test.

All eight have actual compact counterparts in pinned Homepage v2.11.0, commit `97a69822f95b7ca62e8f1b1e6f551875b92433c0`. Homepage and SPDpage compact variants share identical compact fixture response values and configuration. This compares the selected native implementations, not all custom widgets or all possible configurations.

- `spdpage-expanded/`: 32 captures, 17 fixture routes, no unexpected routes or browser errors.
- `spdpage-compact/`: 32 captures, 9 routes, no unexpected routes or browser errors.
- `homepage/`: 32 captures, 9 routes, no unexpected routes or browser errors.
- Native contract/UI tests: 58/58, 22 files.
- Fixed clock 2027-01-01 12:00 UTC, 1440 × 1000 viewport, per-card WebP at 664px width.
- Visual inspection: native cards and metrics display as expected; long metadata in the shared list-row note has native single-line truncation (Bazarr and Jackett). This gallery does not change application CSS.

### Reproduce

With project dependencies installed (frozen pnpm lockfile), Python Playwright, Pillow and PyYAML, and a compatible Chromium, from a scratch SPDpage source checkout:

```sh
python3 scripts/widget-gallery-media.py . --components --out /tmp/media-expanded --port 3989
python3 scripts/widget-gallery-media.py . --components --compact --out /tmp/media-compact --port 3987
```

For native upstream compact, check out pinned Homepage source in separate scratch directory. Copy only gallery harness files into the scratch checkout; use its unmodified widgets and CSS:

```sh
mkdir -p "$HP/scripts/widget-gallery-media-ui"
cp "$SPD/scripts/widget-gallery-media-ui/"{index.html,translation.js,vite.config.mjs} "$HP/scripts/widget-gallery-media-ui/"
cp "$SPD/scripts/widget-gallery-media-ui/main-upstream.jsx" "$HP/scripts/widget-gallery-media-ui/main.jsx"
python3 "$SPD/scripts/widget-gallery-media.py" "$HP" --components --upstream --icon-root "$SPD/public/spdpage/icons" --out /tmp/media-homepage --port 3988
```

Set `CHROMIUM` to the actual compatible binary if necessary. Capture manifests contain exact rendered text, dimensions, routes and theme for audit. Verify stored artifacts using `sha256sum -c SHA256SUMS` here. Reproduced bytes may differ by browser build or rendering platform. No site changes.

## Polski

Wyłącznie przygotowanie, bez publikacji witryny, budowania obrazu oraz wdrożenia DEV. Natywne komponenty SPDpage i produkcyjny CSS z dokładnego commitu `3663f2e7869b218739e08d6e3df230e995167803`. Osiem widgetów: Audiobookshelf, Jellystat, Kavita, Bazarr, Prowlarr, Jackett, Maintainerr i Tautulli. Identyczne deterministyczne fikcyjne odpowiedzi z kontraktów API zasilają rzeczywiste komponenty kompaktowe i rozszerzone, w językach EN/PL i motywach jasnym/ciemnym. Nazwy treści oraz indeksatorów są fikcyjne; bez danych konta, klientów, URL, tokenów i nazw użytkowników. Mocki na granicy API interfejsu nie dowodzą zgodności z rzeczywistymi instancjami ani logowaniem.

Wszystkie osiem ma rzeczywisty odpowiednik kompaktowy w Homepage v2.11.0, commit `97a69822f95b7ca62e8f1b1e6f551875b92433c0`. Oba warianty kompaktowe otrzymują identyczne dane i konfigurację. Porównanie dotyczy wybranych natywnych widgetów, nie wszystkich możliwych konfiguracji lub widgetów własnych.

- `spdpage-expanded/`: 32 zrzuty, 17 tras testowych, bez nieoczekiwanych tras i błędów przeglądarki.
- `spdpage-compact/` i `homepage/`: po 32 zrzuty, po 9 tras, bez nieoczekiwanych tras i błędów.
- Testy kontraktów i GUI: 58/58, 22 pliki.
- Stały zegar 1.01.2027, godz. 12 UTC, ekran 1440 × 1000, zrzuty kart WebP o szerokości 664 px.
- Oględziny wizualne: natywne karty i wartości są widoczne; długie informacje dodatkowe w wierszach Bazarr i Jackett ulegają natywnemu skróceniu do jednej linii. Galeria nie zmienia CSS aplikacji.

Odtworzenie według poleceń powyżej, zawsze w nowych katalogach. Manifesty zawierają rzeczywisty tekst, wymiary, trasy i motywy. Sumy SHA-256 sprawdzić poleceniem `sha256sum -c SHA256SUMS` w tym katalogu. Bajty ponownie wyrenderowanych plików mogą zależeć od wersji przeglądarki i środowiska. Bez publikacji.
