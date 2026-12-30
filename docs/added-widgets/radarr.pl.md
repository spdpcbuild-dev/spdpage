[English](radarr.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Radarr

![Radarr](images/radarr.pl.webp)

Co się pobiera, z plakatem, postępem i pozostałym czasem, oraz filmy z najbliższych dwóch miesięcy.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/radarr/): adres, klucz i liczby zostają te same. Pojawia się w SPDpage 1.0.8.

## Co pokazuje

| Część             | Co pokazuje                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `wanted` (poszukiwane), `missing` (brakujące), `queued` (w kolejce), `movies` (filmy)                                                              |
| Pobierane         | do sześciu: plakat, rok, postęp, pozostały czas; czerwona kropka oznacza pobieranie, które wymaga uwagi. Odświeżane co 15 sekund                   |
| Nadchodzi         | do sześciu filmów z najbliższych 60 dni z najbliższą datą: w kinach, premiera cyfrowa albo na płycie                                               |
| Kontrolka stanu   | niewidoczna, gdy dane przychodzą; pojawia się, gdy klucz jest odrzucony albo aplikacja nie odpowiada; po naciśnięciu widać wiek ostatniego odczytu |

## W SPDpage

1. W Radarr otwórz **Settings > General** i skopiuj **API Key**.
2. W formularzu skrótu ustaw **Widget** na **Radarr**, wpisz adres, np. `http://192.168.1.10:7878`, i klucz.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Radarr:
        widget:
          type: radarr
          url: http://192.168.1.10:7878
          key: TWOJ_KLUCZ
          extended: true
```

**Warto wiedzieć:** rozszerzony wygląd zastępuje zwykłą listę kolejki, więc `enableQueue` nie jest potrzebne. Kafel tylko odczytuje.

## W oryginalnym Homepage

Liczby pochodzą z [widgetu Radarr](https://gethomepage.dev/widgets/services/radarr/) z Homepage, który umie też wypisać kolejkę. To, co nadchodzi, pokazuje jego [kalendarz](https://gethomepage.dev/widgets/services/calendar/); plakaty wymagają kodu SPDpage.

```yaml
- Media:
    - Radarr:
        widget:
          type: radarr
          url: http://192.168.1.10:7878
          key: TWOJ_KLUCZ
          enableQueue: true
    - Kalendarz:
        widget:
          type: calendar
          view: agenda
          integrations:
            - type: radarr
              service_group: Media
              service_name: Radarr
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
