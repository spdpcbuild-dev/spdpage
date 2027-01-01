# Widget gallery batch 5 / Galeria widgetów, partia 5

## English

Isolated checkpoint, not published. Base source commit `3663f2e7869b218739e08d6e3df230e995167803`. Eight actual native SPDpage widget types: Caddy, Plex, Jellyfin, Immich, PhotoPrism, Nextcloud, NetMap, Home Assistant. Seven native counterparts in pinned Homepage v2.11.0 (NetMap has no native counterpart). Fixture API responses and fixed clock; titles, users, events, hosts, addresses and data are fictional. Photo-gallery widgets use the already bundled repository demo image `docs/assets/blossom_valley.jpg` (SHA-256 `2c3a38a8841065d388f4d7438c005b0b90f2dcc3910b15c003ad0a874421d775`) as a single fixture item. No real user media or newly created imagery. Capture builds actual React components and production UI CSS/locales, not mockup drawings.

Reproduction: follow `docs/WIDGET-GALLERY-PREP.md`. In isolated scratch checkouts run:

```sh
python3 scripts/widget-gallery.py --components --batch 5 . --out /tmp/spdpage-gallery-batch5
python3 "$SPD/scripts/widget-gallery.py" --components --upstream --batch 5 --icon-root "$SPD/public/spdpage/icons" "$HP" --port 3996 --out /tmp/homepage-gallery-batch5
```

Homepage archive v2.11.0 SHA-256 `48015e52b70d1ae63184c9611cb00f3bf949852aed449e79f65cb9e42b8d2533`. Preserve previous batches. SPDpage 32/32 actual native screenshots with 20 expected fixture routes, no unexpected routes/browser errors. Original Homepage validation pending. Both native photo cards verified loaded non-broken repository demo image.

## Polski

Izolowany punkt kontrolny, nieopublikowany. Baza `3663f2e7869b218739e08d6e3df230e995167803`. Osiem natywnych widgetów SPDpage: Caddy, Plex, Jellyfin, Immich, PhotoPrism, Nextcloud, NetMap, Home Assistant. Siedem natywnych odpowiedników w przypiętym Homepage v2.11.0 (brak natywnego NetMap). Fikcyjne odpowiedzi API; stały zegar, przykładowe nazwy, użytkownicy, zdarzenia, hosty, adresy i dane. Galerie zdjęć wykorzystują jedno istniejące repozytoryjne zdjęcie demonstracyjne `docs/assets/blossom_valley.jpg` (suma SHA-256 powyżej), bez prywatnych multimediów i tworzenia nowych obrazów. Harness uruchamia rzeczywiste komponenty React oraz produkcyjny CSS i tłumaczenia, nie makietę. Odtworzenie według poleceń powyżej. Zachowano wcześniejsze partie. Zapisano 32/32 rzeczywistych zrzutów SPDpage, 20 oczekiwanych tras, bez nieznanych tras i błędów przeglądarki. Potwierdzono poprawne załadowanie obrazu demonstracyjnego w obu natywnych kartach zdjęć. Walidacja Homepage w toku.


Checkpoint: pinned native Homepage rendered 28/28, 9 expected routes, zero unknown routes/browser errors. First 16 transferred. / Punkt kontrolny: Homepage 28/28, 9 tras, bez błędów; przesłano pierwszych 16 obrazów.
