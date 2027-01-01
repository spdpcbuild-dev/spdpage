**English** | Polski below

# Netdata: hotfix gallery

Eight real native React renders (widget and settings × English/Polish × dark/light) after global chart control, host inventory discovery and the RX/TX quick choice. The four named demo hosts and all sample readings are fictional fixture responses; no real user data, account, address or credential is present. The captures use the source on the isolated prepared branch at 3edf6a74ba6dcc4ecc50d7f22fbc2cc55ee5a06d plus the fixture/harness and prepared-only two-column spacing and context-specific dimension translations included here. The harness asserts expected requests, localized headings, valid frames and no unknown requests or browser page errors. Source API discovery itself is covered by separate fixture tests, not these pictures. Website remains unchanged.

```sh
python3 scripts/widget-gallery.py --components --batch 4 --widget netdata . --out /tmp/netdata-widget
python3 scripts/widget-gallery.py --components --batch 4 --settings-widget netdata . --out /tmp/netdata-settings
```

# Netdata: galeria po poprawkach

Osiem rzeczywistych renderów natywnych komponentów React (widget i ustawienia × EN/PL × jasny/ciemny) po wprowadzeniu globalnych ustawień wykresów, wykrywania hostów i szybkiego wyboru RX/TX. Cztery przykładowe hosty i wszystkie wartości pochodzą z fikcyjnych odpowiedzi testowych: bez danych użytkownika, adresów lub danych dostępowych. Test przechwytywania sprawdza wymagane zapytania, tłumaczenia nagłówków i brak błędów przeglądarki. Wykrywanie hostów z API pokrywają osobne testy fixture. Dopracowano także dwukolumnowe opcje i tłumaczenia typowych wymiarów CPU/RAM/dysku w przygotowywanej gałęzi. Witryna pozostaje bez zmian.

## PeaNUT live mode / PeaNUT na żywo

Four additional EN/PL × dark/light native captures use three separate fixture API reads at 0, 2 and 4 seconds; all four UPS charts are checked for three real observations. Seconds are visible in live axes, and no ambient options or simulated historical data were added. Source base `00ad27fdbb33efa95b196ba378925df3c9668db4` plus the shared-clock formatting and harness refresh in this update. / Cztery zrzuty EN/PL × jasny/ciemny, trzy odczyty fixture co 2 s, cztery wykresy. Oś czasu pokazuje sekundy; bez sztucznej historii i opcji otoczenia.

```sh
python3 scripts/widget-gallery.py --components --batch 3 --widget peanut --peanut-series . --out /tmp/peanut
```
