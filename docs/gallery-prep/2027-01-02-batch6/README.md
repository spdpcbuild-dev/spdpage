# Network and backup dedicated gallery / Dedykowana galeria sieci i kopii

## English

Thirteen additional genuine native comparisons: Headscale, Tailscale, Gluetun, Cloudflare Tunnel, NextDNS, Authentik, NetAlertX, Pangolin, WireGuard Easy, UniFi, Kopia, UrBackup, Proxmox Backup Server. Actual compact proxy and normalized dedicated reader response contracts; deterministic fictional fixtures only with anonymized extended network entries and reserved example addresses. The pinned Homepage counterpart is genuinely rendered from its original components.

- 52 SPDpage extended, 52 standard, 52 Homepage standard plus 12 SPDpage extended mobile (390px Headscale, WireGuard Easy, Kopia), EN/PL × dark/light: 168 new captures.
- 412 native counter checks and 356 extended row fit/no-overlap checks; all expected routes, no unexpected or browser errors.
- The gallery uncovered detail values squeezing row labels and device names. Shared extended rows now wrap both columns without overlap; measured rows account for detail heights. Existing game-specific lists remain unchanged. NextDNS compact now uses the same translated DNS-status labels as its expanded view for all six languages.
- Source: SPDpage base `25b032a44bc1588caf7de940e549da92c9c5bec9` plus this batch's gallery, shared row layout and NextDNS changes; exact overlays recorded in OVERLAYS.sha256. Pinned upstream v2.11.0 `97a69822f95b7ca62e8f1b1e6f551875b92433c0`.
- 132/132 focused tests (40 files); 13/13 shared list/row tests plus 18/18 NextDNS/list/registry tests (overlap). Full regression 3118/3120, one index-page suite suffered timeout and subsequent assertion during concurrent capture; all 25 tests in that suite passed on isolated rerun without relaxed timeouts. Two previously documented environment-specific suites only excluded. ESLint zero errors (two existing renderer image warnings).
- Previously saved extended-row cards predate this layout-only correction and need refresh before public gallery publication; retain their provenance.

Reproduce with installed dependencies, Python Playwright, Pillow and Chromium:

```sh
python3 scripts/widget-gallery.py . --components --batch 6 --out /tmp/network-expanded
python3 scripts/widget-gallery.py . --components --batch 6 --compact --out /tmp/network-compact
python3 scripts/widget-gallery.py . --components --batch 6 --mobile-widget headscale --out /tmp/network-mobile-headscale
```

For Homepage copy the batch script and renderer files to pinned checkout, use `main-upstream.jsx` as `main.jsx` and pass `--upstream --icon-root /path/to/spdpage/public/spdpage/icons`. Checksums: `sha256sum -c SHA256SUMS`. Preparation only.

## Polski

Trzynaście kolejnych natywnych porównań: Headscale, Tailscale, Gluetun, Cloudflare Tunnel, NextDNS, Authentik, NetAlertX, Pangolin, WireGuard Easy, UniFi, Kopia, UrBackup, Proxmox Backup Server. Rzeczywiste kontrakty API oraz znormalizowane odpowiedzi dedykowanych czytników; wyłącznie deterministyczne fikcyjne dane, anonimizowane wpisy sieciowe i przykładowe adresy z zakresów dokumentacyjnych. Oryginalny Homepage renderowany z przypiętych komponentów.

- Po 52 zrzuty SPDpage rozszerzonych, standardowych i Homepage standardowych oraz 12 mobilnych SPDpage (390px Headscale, WireGuard Easy, Kopia), EN/PL, jasny/ciemny: 168 nowych zrzutów.
- 412 kontroli liczników i 356 kontroli dopasowania wierszy bez nakładania. Wszystkie wymagane trasy, brak błędów.
- Galeria ujawniła ściskanie nazw urządzeń przez szczegóły. Wspólne wiersze rozszerzone zawijają obie kolumny bez kolizji, pomiar wysokości uwzględnia szczegóły. Dedykowane listy gier bez zmian. NextDNS w kompaktowym widoku używa tych samych tłumaczeń statusów DNS co w rozszerzonym, we wszystkich sześciu językach.
- Rewizje bazowe podano wyżej; sumy zmian w OVERLAYS.sha256.
- 132/132 testów celowanych (40 plików), dodatkowo 13/13 testów list i wierszy oraz 18/18 testów NextDNS/list/rejestru (z nakładaniem). Regresja 3118/3120: przekroczenie czasu i następująca po nim asercja w jednym zestawie podczas równoległego renderowania; oddzielna powtórka 25/25 bez zmiany limitów czasu. Wyłączone wyłącznie dwa wcześniej opisane zestawy zależne od środowiska. ESLint bez błędów (dwa dotychczasowe ostrzeżenia renderera).
- Starsze zrzuty korzystające ze wspólnego komponentu wierszy zachowują źródło historyczne; przed publiczną galerią trzeba je odświeżyć po korekcie.

Odtworzenie według poleceń powyżej; dla Homepage skopiować renderer i plik partii do przypiętej wersji, użyć main-upstream.jsx jako main.jsx. Bez publikacji, budowy obrazu czy wdrożenia.
