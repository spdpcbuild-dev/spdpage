# Widget gallery batch 4 / Galeria widgetów, partia 4

## English

Complete core gallery, not approved for publication. Actual SPDpage native compact and expanded components captured from source `feb8c0a1146ce0396ebf3d72933693f9d4d89a70` (archive SHA-256 `1f9220fcae3c69e3b0cb6c707221a38387d584dadfc8a97c18bc5ae379bf5627`). Fictional response fixtures, no private data. Netdata (host catalogue, real supplied CPU/RAM samples), Uptime Kuma (status, observed checks, incident), AdGuard Home (DNS filter/client/period counts), Portainer (environment and health), Beszel (host readings), Scrutiny (drives and readings), Checkmk (host/service health), Gitea (repository activity). EN/PL × dark/light; fixed 2027-01-01 12:00 UTC. Actual rendering completed 32/32 with 25 expected routes, no unexpected routes or browser errors; the executor disconnected during transfer, so 31 original screenshots were preserved. Missing `uptimekuma-pl-light.webp` was regenerated from reconstructed harness at `b0b691b1c9ed6a0a8dfe44b5260a67d74fc3c5b0` in a four-variant run (4/4, 3 routes, no unexpected routes/errors). Its text/theme/dimensions exactly match the original manifest, but image bytes differ. `kuma-rerender-capture.json` preserves the new provenance and checksums reflect actual saved bytes. All 32 SPDpage variants are now present. No site publication or deployment.

### Reproduce

Follow dependencies/browser setup in `docs/WIDGET-GALLERY-PREP.md`. Run from source in new output directory:

```sh
python3 scripts/widget-gallery.py --components --batch 4 . --out /tmp/spdpage-gallery-batch4
```

Pinned native Homepage v2.11.0 source archive SHA-256 `48015e52b70d1ae63184c9611cb00f3bf949852aed449e79f65cb9e42b8d2533`. In separate scratch checkout copy updated fixture harness and use upstream main component as instructed in the original gallery docs:

```sh
python3 "$SPD/scripts/widget-gallery.py" --components --upstream --batch 4 --icon-root "$SPD/public/spdpage/icons" "$HP" --port 3996 --out /tmp/homepage-gallery-batch4
```

All eight have actual upstream native compact counterparts. Netdata original compact alarms and SPDpage additional CPU/RAM, Portainer original container list vs aggregate summary. Comparisons are of selected native widgets, not all configurable/custom widgets possible in either product. Original Homepage comparison completed 32/32 with 14 expected routes, zero unknown routes/errors. Native source contract/UI tests: 19 files, 66 tests all passed. A raw Kuma incident now includes the genuine upstream createdDate field; the original Homepage renders the elapsed number as `4m` from a 4-hour timestamp difference, while SPDpage shows one incident, so do not equate the counters. Netdata editor: 4/4 (2 routes, no unexpected routes/errors, 664×2008px), actual hosted editor with local state and 8 representative metrics across 7 categories, no complete Dashboard Save workflow. Fixture frame positions the real fixed panel statically to capture full controls. Kuma mobile: 4/4 (3 routes, no unexpected routes/errors, 370px card on 390px viewport). Fixture-only component captures do not establish live API compatibility or authenticated behavior. Prior three batches remain unchanged.

## Polski

Komplet podstawowy galerii, nie do publikacji. Rzeczywiste natywne komponenty SPDpage (kompaktowe i rozszerzone), ze źródła `feb8c0a1146ce0396ebf3d72933693f9d4d89a70`. Dane testowe bez prywatnych danych. Netdata (hosty i dostarczone próbki CPU/RAM), Uptime Kuma (stan, zaobserwowane kontrole i incydent), AdGuard Home (filtry, anonimowi klienci i okresowe liczniki DNS), Portainer (środowiska, stan), Beszel (odczyty hostów), Scrutiny (dyski), Checkmk (stan hostów/usług), Gitea (aktywność repozytoriów). Wersje EN/PL × jasny/ciemny, stały zegar 1.01.2027, 12 UTC. Render ukończono 32/32, 25 oczekiwanych tras, brak błędów przeglądarki i nieoczekiwanych tras. Połączenie wykonawcze zerwano w trakcie przesyłania: zachowano 31 pierwotnych obrazów. Brakujący `uptimekuma-pl-light.webp` odtworzono z harnessu w commicie `b0b691b1c9ed6a0a8dfe44b5260a67d74fc3c5b0` w przebiegu czterech wariantów (4/4, 3 trasy, brak błędów). Tekst, motyw i wymiary są identyczne z pierwotnym manifestem, lecz bajty obrazu są inne. `kuma-rerender-capture.json` dokumentuje pochodzenie, sumy SHA-256 odpowiadają rzeczywistym plikom. Wszystkie 32 warianty SPDpage są zapisane. Bez publikacji lub wdrożenia.

Odtworzenie według poleceń powyżej, zawsze w nowych katalogach. Wszystkie osiem ma rzeczywiste natywne odpowiedniki kompaktowe w Homepage. Netdata: alarmy vs dodatkowe CPU/RAM; Portainer: lista kontenerów vs podsumowanie zbiorcze. Porównanie dotyczy wybranych natywnych widgetów, nie wszystkich możliwych konfiguracji ani widgetów własnych. Porównanie Homepage ukończone 32/32, 14 oczekiwanych tras, bez nieznanych tras i błędów. Testy: 19 plików, 66 testów zaliczonych. Pole createdDate uzupełniono w surowej odpowiedzi testowej Kuma zgodnie z kontraktem Homepage; oryginalny widget pokazuje `4m` dla różnicy 4 godzin, a SPDpage liczbę incydentów (1), więc nie są to równoważne liczniki. Edytor Netdata: 4/4 (2 trasy, bez błędów, 664×2008 px), faktyczny komponent edytora z lokalnym stanem i 8 przykładowymi metrykami w 7 kategoriach, bez całego procesu zapisu dashboardu. Ramka testowa ustawia panel statycznie, aby zrzut objął wszystkie rzeczywiste kontrolki. Mobilny Kuma: 4/4 (3 trasy, bez błędów, karta 370 px przy ekranie 390 px). Izolowane komponenty testowe nie dowodzą zgodności produkcyjnych API lub autoryzacji. Dotychczasowe trzy partie pozostają bez zmian.


Optional native captures / Dodatkowe natywne zrzuty:

```sh
python3 scripts/widget-gallery.py --components --batch 4 --settings-widget netdata . --out /tmp/spdpage-gallery-batch4-editor
python3 scripts/widget-gallery.py --components --batch 4 --mobile-widget uptimekuma . --out /tmp/spdpage-gallery-batch4-mobile
```

## Standard widget cards / Standardowe kafelki

32 additional native captures: eight widgets × EN/PL × dark/light, using the shared compact layout from dev 42e9b6b and prepared commit a219abc. Fictional data; no extended details appear in compact mode. / 32 dodatkowe natywne rendery ośmiu widgetów w widoku standardowym, EN/PL i oba motywy. Dane testowe; bez szczegółów rozszerzonych.
