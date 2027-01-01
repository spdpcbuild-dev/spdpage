**English** | Polski below

# Netdata: hotfix gallery

Sixteen native React captures after the shared standard-grid and Netdata host-tab hotfix (desktop widget/settings, compact mobile and expanded mobile × EN/PL × dark/light). Source: prepared commit a219abc6e9eb7e1b4c59b3cda559f379f044373c, synchronized with dev 42e9b6b2dce853a5719738b99e3d4bc6702c4b69, plus capture harness changes. All values and four host names are fixtures. The compact card shows current RX/TX in MB/s; the expanded card switches between hosts with shared metric settings and an explicitly offline host. No real account data or addresses. The capture checks the host routes, localized labels, valid frames and absence of browser errors. Separate tests cover API discovery and unit conversion. No website publication.

# Netdata: galeria po poprawkach

Szesnaście rzeczywistych renderów React: widget i ustawienia na desktopie oraz widok standardowy i rozszerzony na urządzeniu mobilnym, w EN/PL i jasnym/ciemnym motywie. Wartości i cztery hosty są testowe. Aktualne RX/TX w MB/s, karty hostów ze wspólnymi ustawieniami i stan offline. Test przechwytywania sprawdza zapytania hostów, tłumaczenia, poprawność renderów i brak błędów przeglądarki. Bez publikacji witryny.

## PeaNUT live mode / PeaNUT na żywo

Four additional EN/PL × dark/light native captures use three separate fixture API reads at 0, 2 and 4 seconds; all four UPS charts are checked for three real observations. Seconds are visible in live axes, and no ambient options or simulated historical data were added. Source base `00ad27fdbb33efa95b196ba378925df3c9668db4` plus the shared-clock formatting and harness refresh in this update. / Cztery zrzuty EN/PL × jasny/ciemny, trzy odczyty fixture co 2 s, cztery wykresy. Oś czasu pokazuje sekundy; bez sztucznej historii i opcji otoczenia.

```sh
python3 scripts/widget-gallery.py --components --batch 3 --widget peanut --peanut-series . --out /tmp/peanut
```
