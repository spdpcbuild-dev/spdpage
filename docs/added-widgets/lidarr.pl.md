[English](lidarr.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Lidarr

![Lidarr](images/lidarr.pl.webp)

Co się pobiera, z okładką, postępem i pozostałym czasem, oraz albumy z najbliższych dwóch miesięcy.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/lidarr/): adres, klucz i liczby zostają te same. Pojawia się w SPDpage 1.0.8.

## Co pokazuje

| Część             | Co pokazuje                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `wanted` (poszukiwane), `missing` (brakujące), `queued` (w kolejce), `artists` (artyści)                                                                                  |
| Pobierane         | do sześciu: okładka, artysta, album, postęp, pozostały czas; czerwona kropka oznacza pobieranie, które wymaga uwagi. Odświeżane co 15 sekund       |
| Nadchodzi         | do sześciu albumów z najbliższych 60 dni z dniem premiery                                                                                          |
| Kontrolka stanu   | niewidoczna, gdy dane przychodzą; pojawia się, gdy klucz jest odrzucony albo aplikacja nie odpowiada; po naciśnięciu widać wiek ostatniego odczytu |

W **Pokazywane dane** można włączyć dodatkowo **Brakujące**: liczba brakujących utworów według statystyk monitorowanej biblioteki. Nie zmienia dotychczasowych ustawień; kreska oznacza brak statystyk.

## W SPDpage

1. W Lidarr otwórz **Settings > General** i skopiuj **API Key**.
2. W formularzu skrótu ustaw **Widget** na **Lidarr**, wpisz adres, np. `http://192.168.1.10:8686`, i klucz.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Lidarr:
        widget:
          type: lidarr
          url: http://192.168.1.10:8686
          key: TWOJ_KLUCZ
          extended: true
```

**Warto wiedzieć:** kafel tylko odczytuje.

## W oryginalnym Homepage

Liczby pochodzą z [widgetu Lidarr](https://gethomepage.dev/widgets/services/lidarr/) z Homepage. To, co nadchodzi, pokazuje jego [kalendarz](https://gethomepage.dev/widgets/services/calendar/); plakaty wymagają kodu SPDpage.

```yaml
- Media:
    - Lidarr:
        widget:
          type: lidarr
          url: http://192.168.1.10:8686
          key: TWOJ_KLUCZ
    - Kalendarz:
        widget:
          type: calendar
          view: agenda
          integrations:
            - type: lidarr
              service_group: Media
              service_name: Lidarr
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
