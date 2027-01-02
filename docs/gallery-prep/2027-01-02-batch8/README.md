# Final newly extended widget comparisons / Ostatnie porównania rozbudowanych widgetów

## English

Five native comparisons for Emby, MikroTik, Navidrome, CoinMarketCap and Stocks. Authentic native-rendered components with deterministic, fictional fixture responses: made-up media titles, router data and DEMO quotes, not real quotations or financial advice. Navidrome's optional named album/artist details are explicitly selected only for fictional fixture records. No remote APIs are called.

- 20 SPDpage expanded, 20 SPDpage standard and 20 pinned Homepage standard captures; EN/PL × dark/light; 60 additional images.
- 64 native counter checks and 44 extended row checks. Quote-detail controls independently selected in fixture configuration and the expected 4/5 detail fields confirmed in both languages and themes. No detail blocks in standard mode; all API routes expected, no unexpected or browser errors.
- CoinMarketCap and Stocks intentionally have no icon in this gallery (no exact logo in existing icon pack). Compact maintains original list rendering; quote details come from already returned values, no extra queries.
- Actual source base SPDpage `b0ecaf92d865b0f25b63d2d10f542bdc9b644bba` plus this gallery harness only, upstream v2.11.0 `97a69822f95b7ca62e8f1b1e6f551875b92433c0`.
- 67/67 targeted tests, 16 files, zero ESLint errors (two existing renderer image warnings); index and checksums validated.

Reproduce with installed dependencies, Python Playwright, Pillow and Chromium:

```sh
python3 scripts/widget-gallery.py . --components --batch 8 --out /tmp/last-expanded
python3 scripts/widget-gallery.py . --components --batch 8 --compact --out /tmp/last-compact
```

For Homepage use pinned checkout, copy batch and renderer files, use main-upstream.jsx as main.jsx; pass `--upstream --icon-root /path/to/spdpage/public/spdpage/icons`. Checksums: `sha256sum -c SHA256SUMS`. Preparation only.

## Polski

Pięć kolejnych natywnych porównań: Emby, MikroTik, Navidrome, CoinMarketCap i Stocks. Rzeczywiste komponenty renderują deterministyczne fikcyjne odpowiedzi: przykładowe tytuły, dane routera i notowania DEMO, nie rzeczywiste kursy czy porady finansowe. Nazwy albumów i wykonawców w Navidrome włączono świadomie wyłącznie dla fikcyjnych rekordów. Bez połączeń z usługami.

- Po 20 zrzutów SPDpage rozszerzonych, standardowych i Homepage standardowych; EN/PL, jasny/ciemny, 60 nowych obrazów.
- 64 kontrole liczników i 44 wierszy rozszerzonych. Niezależnie wybrane opcje notowań i potwierdzone 4/5 pól w obu językach i motywach. Brak szczegółów w standardzie; wszystkie trasy, brak błędów.
- CoinMarketCap i Stocks celowo bez ikony w galerii (brak właściwych znaków w pakiecie). Standardowe listy bez zmian, szczegóły notowań z już zwróconych wartości, bez nowych zapytań.
- Rewizje bazowe podano wyżej; wyłącznie zmiany renderera galerii. 67/67 testów celowanych, 16 plików, lint bez błędów (dwa dotychczasowe ostrzeżenia renderera), indeks i sumy poprawne.

Odtworzenie według poleceń powyżej, a dla Homepage według instrukcji z poprzednich partii. Bez publikacji, budowy obrazu czy wdrożenia.
