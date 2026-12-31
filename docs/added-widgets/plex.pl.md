[English](plex.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Plex

![Plex](images/plex.pl.webp)

Co jest odtwarzane, z plakatem, osobą, urządzeniem, postępem i pozostałym czasem, oraz czy Plex transkoduje; niżej ostatnio dodane tytuły.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/plex/): adres, klucz i liczby zostają te same.

## Co pokazuje

| Część                                  | Co pokazuje                                                                                                          |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`)                      | `streams` (odtwarzane), `albums`, `movies`, `tv`                                                                     |
| Teraz odtwarzane                       | plakat, tytuł, odcinek, osoba, urządzenie, pauza, transkodowanie, postęp i pozostałe minuty; odświeżane co 15 sekund |
| Ostatnio dodane filmy, seriale, albumy | tytuły z plakatami lub okładkami i czasem dodania; serial to jeden wiersz z najnowszym odcinkiem                     |

## W SPDpage

1. W Plex Web otwórz dowolny tytuł i wybierz **Get Info > View XML**. Adres strony, która się otworzy, kończy się na `X-Plex-Token=`; to, co dalej, jest kluczem.
2. W formularzu skrótu ustaw **Widget** na **Plex**, wpisz adres serwera, np. `http://192.168.1.10:32400`, i klucz.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Plex:
        widget:
          type: plex
          url: http://192.168.1.10:32400
          key: TWOJ_TOKEN
          extended: true
          showMovies: 4 # opcjonalnie: ostatnio dodane filmy, seriale i albumy; 0 wyłącza listę, najwyżej 10
          showSeries: 2
          showAlbums: 0
```

**Ostatnio dodane: ile pokazywać** w formularzu ma osobną liczbę dla filmów (`showMovies`), seriali (`showSeries`) i albumów (`showAlbums`): **Automatycznie**, **Brak** albo od 2 do 10. Automatycznie pokazuje po dwa wiersze, a gdy na kaflu jest miejsce, więcej.

## W oryginalnym Homepage

Liczby pochodzą z [widgetu Plex](https://gethomepage.dev/widgets/services/plex/) z Homepage. To, co jest odtwarzane, pokazuje jego [widget Tautulli](https://gethomepage.dev/widgets/services/tautulli/), jeśli masz Tautulli. Ostatnio dodane tytuły odczyta `customapi`; plakaty wymagają kodu SPDpage.

```yaml
- Media:
    - Plex:
        icon: plex.png
        href: http://192.168.1.10:32400/web
        widgets:
          - type: plex
            url: http://192.168.1.10:32400
            key: TWOJ_TOKEN
          - type: tautulli
            url: http://192.168.1.10:8181
            key: TWOJ_KLUCZ_TAUTULLI
            enableUser: true
          - type: customapi # ostatnio dodane
            url: http://192.168.1.10:32400/library/recentlyAdded?X-Plex-Container-Start=0&X-Plex-Container-Size=5
            headers:
              X-Plex-Token: TWOJ_TOKEN
              Accept: application/json
            refreshInterval: 600000
            display: dynamic-list
            mappings:
              items: MediaContainer.Metadata
              name: title
              label: addedAt
              scale: 1000
              format: relativeDate
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
