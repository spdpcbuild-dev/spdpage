# Download and media-processing gallery / Galeria pobierania i przetwarzania

**English**

Sixteen native widget types, rendered with genuine SPDpage standard and extended components and the corresponding Homepage v2.11.0 standard components (reference commit 97a69822f95b7ca62e8f1b1e6f551875b92433c0). Each view has English and Polish, light and dark screenshots. Test data follow the existing widget proxy response shapes and contain only fictional aggregate measurements; no real user services or accounts are contacted.

| Widget | Selected observed charts |
|---|---|
| NZBGet | Download rate, bytes remaining and downloaded |
| pyLoad | Speed, queue |
| Transmission, Deluge, Flood, Qui | Download and upload rates |
| Tdarr | Storage saved |
| JDownloader | Remaining bytes, speed |
| ruTorrent | Upload and download rates |
| autobrr | Approved and rejected pushes |
| Lancache UI | Cache hit and miss bytes |
| FileFlows (v2) | Queue, processed files |
| Medusa | Wanted, queued |
| Mylar | Issues, wanted |
| Readarr | Wanted, books |
| slskd | Downloads, uploads |

The extended charts are actual observations of three controlled responses at elapsed 0/30/60 seconds. They are not stored production history. The tests require three points per selected series, localized headings, all expected routes, no unexpected route or browser error. Each capture manifest records the rendered text, point count and source. The upstream rendering uses matching data and is a comparison of native defaults with selected fields, not a claim about all possible Homepage configurations.

**Polski**

Szesnaście widgetów w trzech natywnych wariantach: SPDpage standardowy i rozszerzony oraz Homepage v2.11.0 standardowy. Każdy w dwóch językach i motywach. Dane są fikcyjnymi agregatami o strukturze zgodnej z istniejącymi kontraktami proxy; nie kontaktowano prywatnych usług ani kont.

| Widget | Wybrane wykresy obserwacji |
|---|---|
| NZBGet | Prędkość, bajty pozostałe i pobrane |
| pyLoad | Prędkość i kolejka |
| Transmission, Deluge, Flood, Qui | Prędkości pobierania i wysyłania |
| Tdarr | Zaoszczędzone miejsce |
| JDownloader | Pozostałe bajty i prędkość |
| ruTorrent | Prędkości wysyłania i pobierania |
| autobrr | Zaakceptowane i odrzucone zgłoszenia |
| Lancache UI | Bajty trafień i chybień cache |
| FileFlows (v2) | Kolejka i przetworzone pliki |
| Medusa | Poszukiwane i w kolejce |
| Mylar | Zeszyty i poszukiwane |
| Readarr | Poszukiwane i książki |
| slskd | Pobrania i wysyłania |

Wykresy rejestrują trzy rzeczywiste odczyty odpowiedzi testowych w chwilach 0/30/60 s, nie historię produkcyjną. Sprawdzono lokalizowane nagłówki, wszystkie oczekiwane trasy, brak błędów przeglądarki i trzy punkty każdego wybranego wykresu. Manifest zawiera tekst, liczbę punktów i rewizję. Porównanie nie oznacza ograniczeń dowolnej niestandardowej konfiguracji Homepage.

## Reproduce / Odtworzenie

Run captures sequentially to avoid competing Vite command locks. / Uruchamiaj po kolei, bez rywalizacji o blokady Vite.

```sh
for f in downloads downloads2; do
  python3 scripts/widget-gallery-metrics/capture.py --fixtures scripts/widget-gallery-metrics/$f-fixtures.json --out "/tmp/$f-expanded"
  python3 scripts/widget-gallery-metrics/capture.py --compact --fixtures scripts/widget-gallery-metrics/$f-fixtures.json --out "/tmp/$f-standard"
done
```

For the reference, copy the harness files into the pinned, unmodified Homepage checkout scratch directory and run with `--upstream --icon-root /path/to/spdpage/public/spdpage/icons`. SPDpage source base: 7ed4553d73d0823d941cb8fea4791bfe1a858405 plus these capture harness and fixture changes; no application code changes. / Źródło SPDpage: podana rewizja plus zmiany testowego harnessu i danych; bez zmian kodu aplikacji.

Validation: 96/96 targeted tests across 43 files; harness lint 0 errors (two existing image warnings). No public image or site published.
