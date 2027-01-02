# Operational telemetry gallery / Galeria telemetrii operacyjnej

## English

Ten additional native comparisons: APC UPS, Dockhand, What's Up Docker, Pulse, Homebridge, Gotify, Glances, Frigate, Moonraker, Pterodactyl. Actual compact proxy and normalized dedicated reader contracts with fictional data; no real service connections, camera events, private notification content or host identifiers.

- 40 SPDpage extended, 40 standard, 40 pinned Homepage standard and four 390px mobile Glances captures: EN/PL × dark/light, 124 additional images.
- 216 counter and 308 extended row checks. All expected routes and no unexpected or browser errors; Glances compact absolute-positioned readings now fit above the details, verified in native desktop and mobile rendering. Standard Glances card unchanged.
- Gotify uses aggregate count responses in SPDpage and original arrays in pinned Homepage, both with matching values and no content. Pinned Frigate requests an empty event list even when the display is disabled; SPDpage does not request it. Vite uses the default Next image configuration in the fixture renderer. APC and Moonraker compact keep vendor-provided status/unit strings as before; detail labels are localized. Moonraker uses the related Klipper icon, not a purported Moonraker logo.
- Source: SPDpage base `6e88de6e85dafd2178c885b7e21875caedac4852` plus this batch's gallery and Glances-only containment change (OVERLAYS.sha256). Pinned Homepage v2.11.0 `97a69822f95b7ca62e8f1b1e6f551875b92433c0`.
- 144/144 targeted tests, 51 files; 73/73 Glances follow-ups in 22 files (overlap). Full isolated regression 3121/3121, 743 files; only the two previously documented sandbox-dependent suites excluded. Zero ESLint errors (two existing renderer image warnings); checksums/index verified.

Reproduce with installed dependencies, Python Playwright, Pillow and Chromium:

```sh
python3 scripts/widget-gallery.py . --components --batch 7 --out /tmp/ops-expanded
python3 scripts/widget-gallery.py . --components --batch 7 --compact --out /tmp/ops-compact
python3 scripts/widget-gallery.py . --components --batch 7 --mobile-widget glances --out /tmp/ops-mobile-glances
```

For Homepage copy the batch script and renderer to the pinned checkout, use `main-upstream.jsx` as `main.jsx` and pass `--upstream --icon-root /path/to/spdpage/public/spdpage/icons`. Checksums: `sha256sum -c SHA256SUMS`. Preparation only.

## Polski

Dziesięć kolejnych natywnych porównań: APC UPS, Dockhand, What's Up Docker, Pulse, Homebridge, Gotify, Glances, Frigate, Moonraker, Pterodactyl. Rzeczywiste kontrakty API i znormalizowane odpowiedzi dedykowanych czytników, wyłącznie fikcyjne dane; bez odczytu usług, zdarzeń kamer, prywatnej treści powiadomień czy identyfikatorów hostów.

- Po 40 zrzutów SPDpage rozszerzonych, standardowych, Homepage standardowych i cztery mobilne Glances (390px), EN/PL × jasny/ciemny: 124 nowe obrazy.
- 216 kontroli liczników i 308 wierszy rozszerzonych; wszystkie trasy, brak błędów. Kompaktowe wartości Glances umieszczone nad szczegółami, sprawdzone w rzeczywistym renderze desktop i mobile. Standard bez zmiany.
- Gotify w SPDpage otrzymuje agregaty, w Homepage oryginalne tablice tych samych liczników, bez treści. Stary Frigate pobiera pustą listę zdarzeń mimo wyłączenia wyświetlania, SPDpage nie odpytuje. Vite korzysta z domyślnej konfiguracji obrazów Next w rendererze. Kompakt APC i Moonraker zachowuje surowe napisy wartości producenta, szczegóły lokalizowane. Moonraker korzysta z powiązanej ikony Klipper, nie rzekomego logo Moonraker.
- Rewizje bazowe podano wyżej; sumy zmian w OVERLAYS.sha256.
- 144/144 celowanych testów, 51 plików; 73/73 testów Glances w 22 plikach (z nakładaniem). Pełna izolowana regresja 3121/3121, 743 pliki; wyłącznie dwa wcześniej udokumentowane zestawy zależne od środowiska pominięte. ESLint bez błędów (dwa dotychczasowe ostrzeżenia renderera), indeks i sumy poprawne.

Odtworzenie według poleceń powyżej, a dla Homepage według instrukcji z poprzednich partii. Bez publikacji, budowy obrazu czy wdrożenia.
