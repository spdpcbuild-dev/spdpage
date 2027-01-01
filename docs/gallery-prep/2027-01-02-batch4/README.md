# Widget gallery batch 4 / Galeria widgetów, partia 4

## English

Isolated checkpoint; not approved for publication. Actual SPDpage native compact and expanded components captured from source `feb8c0a1146ce0396ebf3d72933693f9d4d89a70` (archive SHA-256 `1f9220fcae3c69e3b0cb6c707221a38387d584dadfc8a97c18bc5ae379bf5627`). Fictional response fixtures, no private data. Netdata (host catalogue, real supplied CPU/RAM samples), Uptime Kuma (status, observed checks, incident), AdGuard Home (DNS filter/client/period counts), Portainer (environment and health), Beszel (host readings), Scrutiny (drives and readings), Checkmk (host/service health), Gitea (repository activity). EN/PL × dark/light; fixed 2027-01-01 12:00 UTC. Actual rendering completed 32/32 with 25 expected routes, no unexpected routes or browser errors; the executor disconnected during transfer, so 31 screenshots and original capture manifest are preserved. Missing `uptimekuma-pl-light.webp` is listed in original manifest but not the checksum manifest. Harness source reconstructed from the tested edits after disconnect; not re-verified byte-for-byte, pending rerun. No site publication or deployment.

### Reproduce

Follow dependencies/browser setup in `docs/WIDGET-GALLERY-PREP.md`. Run from source in new output directory:

```sh
python3 scripts/widget-gallery.py --components --batch 4 . --out /tmp/spdpage-gallery-batch4
```

Pinned native Homepage v2.11.0 source archive SHA-256 `48015e52b70d1ae63184c9611cb00f3bf949852aed449e79f65cb9e42b8d2533`. In separate scratch checkout copy updated fixture harness and use upstream main component as instructed in the original gallery docs:

```sh
python3 "$SPD/scripts/widget-gallery.py" --components --upstream --batch 4 --icon-root "$SPD/public/spdpage/icons" "$HP" --port 3996 --out /tmp/homepage-gallery-batch4
```

All eight have actual upstream native compact counterparts. Netdata original compact alarms and SPDpage additional CPU/RAM, Portainer original container list vs aggregate summary. Comparisons are of selected native widgets, not all configurable/custom widgets possible in either product. Original Homepage comparison and targeted tests are pending regeneration; separate Netdata editor and mobile captures not yet included. Fixture-only component captures do not establish live API compatibility or authenticated behavior. Prior three batches remain unchanged.

## Polski

Izolowany punkt kontrolny, nie do publikacji. Rzeczywiste natywne komponenty SPDpage (kompaktowe i rozszerzone), ze źródła `feb8c0a1146ce0396ebf3d72933693f9d4d89a70`. Dane testowe bez prywatnych danych. Netdata (hosty i dostarczone próbki CPU/RAM), Uptime Kuma (stan, zaobserwowane kontrole i incydent), AdGuard Home (filtry, anonimowi klienci i okresowe liczniki DNS), Portainer (środowiska, stan), Beszel (odczyty hostów), Scrutiny (dyski), Checkmk (stan hostów/usług), Gitea (aktywność repozytoriów). Wersje EN/PL × jasny/ciemny, stały zegar 1.01.2027, 12 UTC. Render ukończono 32/32, 25 oczekiwanych tras, brak błędów przeglądarki i nieoczekiwanych tras. Połączenie wykonawcze zerwano w trakcie przesyłania: zachowano 31 obrazów i oryginalny manifest, brakuje `uptimekuma-pl-light.webp`. Sumy SHA-256 obejmują tylko zachowane pliki. Kod harnessu odtworzono na podstawie przetestowanych zmian po zerwaniu połączenia; zgodność bajtowa nie została ponownie sprawdzona, potrzebny rerun. Bez publikacji lub wdrożenia.

Odtworzenie według poleceń powyżej, zawsze w nowych katalogach. Wszystkie osiem ma rzeczywiste natywne odpowiedniki kompaktowe w Homepage. Netdata: alarmy vs dodatkowe CPU/RAM; Portainer: lista kontenerów vs podsumowanie zbiorcze. Porównanie dotyczy wybranych natywnych widgetów, nie wszystkich możliwych konfiguracji ani widgetów własnych. Porównanie Homepage oraz testy wymagają odtworzenia; nie dołączono jeszcze mobilnego wariantu i edytora Netdata. Izolowane komponenty testowe nie dowodzą zgodności produkcyjnych API lub autoryzacji. Dotychczasowe trzy partie pozostają bez zmian.
