**English** | Polski below

# Knowledge, documents and household gallery

96 native browser captures: 8 widgets (Homebox, Mealie, Paperless-ngx, Plant-it, Changedetection.io, FreshRSS, Miniflux, Tandoor) × EN/PL × dark/light × SPDpage compact/expanded and Homepage compact. SPDpage base `00ad27fdbb33efa95b196ba378925df3c9668db4` plus the global live gallery changes in preparation commit `14dfcfe1d2e4e6991c236ab33da4b1b1c40677ba` and the knowledge fixture imports added in this batch. The Homepage components are unmodified from v2.11.0, `97a69822f95b7ca62e8f1b1e6f551875b92433c0`, installed with its lockfile. Changedetection upstream receives fictional raw watch objects matching the sanitized aggregates returned to SPDpage. No user data, URLs, credentials or private assets. No artificial production history; genuine native charts record three separate typed fixture observations each. Paperless, Changedetection and Miniflux also render their native aggregate additional sections.

```sh
python3 scripts/widget-gallery-metrics/capture.py --fixtures scripts/widget-gallery-metrics/knowledge-fixtures.json --out /tmp/knowledge-expanded
python3 scripts/widget-gallery-metrics/capture.py --compact --fixtures scripts/widget-gallery-metrics/knowledge-fixtures.json --out /tmp/knowledge-compact
```

For Homepage reference, copy the harness directory into the pinned source checkout, install its dependencies, run the same command with `--upstream --icon-root /path/to/SPDpage/public/spdpage/icons`. No public website or container build is triggered from this branch.

# Galeria wiedzy, dokumentów i domu

96 natywnych zrzutów przeglądarkowych: 8 widgetów × EN/PL × jasny/ciemny × SPDpage kompakt/rozszerzony oraz Homepage kompakt. Dane fixture są fikcyjnymi agregatami, bez danych osobistych lub dostępowych. Każdy wykres zawiera trzy osobne odczyty odpowiedzi testowej; Paperless, Changedetection i Miniflux prezentują również natywne dodatkowe sekcje agregatów. Zrzuty źródłowego Homepage wykorzystują przypiętą wersję v2.11.0 bez modyfikacji jej komponentów. Brak publikacji witryny i obrazu.
