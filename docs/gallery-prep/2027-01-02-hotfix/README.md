**English** | Polski below

# Netdata: local Agent gallery

Sixteen native React capture variants: desktop widget and settings, mobile standard and expanded, EN/PL × dark/light. Twelve updated after local-only DEV 79142e701c1f2deda733ab408fc97af40e4ede6e (prepared base ae1a4c227419912c18c40c3003340e654acf93ac plus synchronized code and updated harness); four prior mobile standard captures remain valid and unchanged. All values are fictional. Host tabs, picker and extra-agent editor are absent; metrics are discovered from the configured local Agent. Compact and extended RX/TX show consistent fixture values. Tests assert local-only routes, chart count, localization and absence of browser errors.

# Netdata: galeria lokalnego Agenta

Szesnaście natywnych renderów w EN/PL i dwóch motywach; dwanaście aktualnych z widoku rozszerzonego desktop/mobile i edytora, cztery wcześniejsze standardowe mobilne pozostają aktualne. Dane testowe; usunięto zakładki, wybór hosta i dodatkowych agentów. Odczyty RX/TX spójne między standardem i rozszerzeniem. Sprawdzone lokalne trasy, liczba wykresów, tłumaczenia i brak błędów przeglądarki. Bez publikacji witryny.

## PeaNUT live mode / PeaNUT na żywo

Four additional EN/PL × dark/light native captures use three separate fixture API reads at 0, 2 and 4 seconds; all four UPS charts are checked for three real observations. Seconds are visible in live axes, and no ambient options or simulated historical data were added. Source base `00ad27fdbb33efa95b196ba378925df3c9668db4` plus the shared-clock formatting and harness refresh in this update. / Cztery zrzuty EN/PL × jasny/ciemny, trzy odczyty fixture co 2 s, cztery wykresy. Oś czasu pokazuje sekundy; bez sztucznej historii i opcji otoczenia.

```sh
python3 scripts/widget-gallery.py --components --batch 3 --widget peanut --peanut-series . --out /tmp/peanut
```
