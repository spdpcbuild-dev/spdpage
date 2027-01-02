# Remaining observed-metric widget gallery / Pozostałe widgety mierników

## English

Five additional native comparisons: Atsumeru, Docker, GameDig, Tube Archivist, Unmanic. All remaining observed-metric catalogue types now have native fixture captures in the prep gallery. Actual widget components and SPDpage metric-history provider render fictional responses at the API boundary, not generated visualizations.

- 20 SPDpage extended, 20 SPDpage standard and 20 pinned Homepage standard captures; EN/PL × dark/light.
- 11 selected chart series per scene with three observations 30 seconds apart (132 rendered points); 152 native counter checks. Every required request observed, no unexpected or browser errors.
- Docker uses actual bulk status/stats endpoints, standard native fields (including RX/TX); Unmanic uses its actual read-only pending tasks POST once and workers GET for the observations. No requests reach live services.
- Atsumeru and GameDig are intentionally icon-free (no exact logo in existing icon pack); Tube Archivist uses the packed generic video icon, not an asserted product logo.
- SPDpage base `7c27558277a42fbeda8cae7b5d8fc527aeb5bb2c` plus this batch's gallery-only changes; pinned Homepage v2.11.0 `97a69822f95b7ca62e8f1b1e6f551875b92433c0`.
- 33/33 focused tests, 12 test files; zero lint errors (two existing image warnings). Checksums and index verified.

Reproduce with installed dependencies, Python Playwright, Pillow and Chromium:

```sh
python3 scripts/widget-gallery-metrics/capture.py --fixtures scripts/widget-gallery-metrics/final-fixtures.json --out /tmp/final-expanded
python3 scripts/widget-gallery-metrics/capture.py --compact --fixtures scripts/widget-gallery-metrics/final-fixtures.json --out /tmp/final-compact
```

For Homepage use the pinned checkout and copy the gallery harness files as described in previous metric gallery README; pass `--upstream --icon-root /path/to/spdpage/public/spdpage/icons` and the same fixture catalogue. The checksum manifest describes stored screenshots; use `sha256sum -c SHA256SUMS`. Preparation only.

## Polski

Pięć kolejnych natywnych porównań: Atsumeru, Docker, GameDig, Tube Archivist, Unmanic. Wszystkie pozostałe typy z rejestru obserwowanych mierników mają już natywne zrzuty testowe w galerii przygotowawczej. Rzeczywiste komponenty widgetów i mechanizm historii SPDpage renderują fikcyjne odpowiedzi API; nie generowane wizualizacje.

- Po 20 zrzutów SPDpage rozszerzonych, standardowych i Homepage standardowych; EN/PL, jasny/ciemny.
- 11 wybranych serii w scenie, trzy obserwacje co 30 sekund (132 punkty), 152 kontrole liczników. Wszystkie wymagane trasy, brak nietypowych żądań i błędów przeglądarki.
- Docker używa rzeczywistych zbiorczych tras statusów/statystyk i domyślnych pól (w tym RX/TX); Unmanic jednorazowego odczytu kolejki POST oraz GET pracowników do obserwacji. Brak połączeń z rzeczywistymi usługami.
- Atsumeru i GameDig bez ikon (w pakiecie brak właściwych znaków); Tube Archivist używa ogólnej ikony wideo, nie logotypu produktu.
- Rewizje bazowe podano wyżej; wyłącznie zmiany renderera galerii. 33/33 testów celowanych, 12 plików, lint bez błędów (dwa dotychczasowe ostrzeżenia dotyczące obrazów), sumy i indeks zaliczone.

Odtworzenie według poleceń powyżej, a dla Homepage według instrukcji z poprzednich galerii. Bez publikacji, budowy obrazu czy wdrożenia.
