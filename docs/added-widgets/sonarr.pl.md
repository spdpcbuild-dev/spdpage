[English](sonarr.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Sonarr

![Sonarr](images/sonarr.pl.webp)

Co się pobiera, z plakatem, odcinkiem, postępem i pozostałym czasem, oraz odcinki z najbliższych dwóch tygodni.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/sonarr/): adres, klucz i liczby zostają te same. Pojawia się w SPDpage 1.0.8.

## Co pokazuje

| Część             | Co pokazuje                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `wanted` (poszukiwane), `missing` (brakujące), `queued` (w kolejce), `series` (seriale)                                                                                                                         |
| Pobierane         | do sześciu: plakat, odcinek, postęp, pozostały czas; cały sezon to jeden wiersz. Czerwona kropka oznacza pobieranie, które wymaga uwagi, np. zablokowany import. Odświeżane co 15 sekund |
| Nadchodzi         | do sześciu odcinków z najbliższych 14 dni, z dniem i godziną oraz informacją, czy są już pobrane                                                                                         |
| Kontrolka stanu   | niewidoczna, gdy dane przychodzą; pojawia się, gdy klucz jest odrzucony albo aplikacja nie odpowiada; po naciśnięciu widać wiek ostatniego odczytu                                       |

W **Pokazywane dane** można włączyć dodatkowo **Brakujące**: liczba brakujących odcinków według statystyk monitorowanej biblioteki. Nie zmienia dotychczasowych ustawień; kreska oznacza brak statystyk.

## W SPDpage

1. W Sonarr otwórz **Settings > General** i skopiuj **API Key**.
2. W formularzu skrótu ustaw **Widget** na **Sonarr**, wpisz adres, np. `http://192.168.1.10:8989`, i klucz.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Sonarr:
        widget:
          type: sonarr
          url: http://192.168.1.10:8989
          key: TWOJ_KLUCZ
          extended: true
```

**Warto wiedzieć:** rozszerzony wygląd zastępuje zwykłą listę kolejki, więc `enableQueue` nie jest potrzebne. Kafel tylko odczytuje.

## W oryginalnym Homepage

Liczby pochodzą z [widgetu Sonarr](https://gethomepage.dev/widgets/services/sonarr/) z Homepage, który umie też wypisać kolejkę. To, co nadchodzi, pokazuje jego [kalendarz](https://gethomepage.dev/widgets/services/calendar/); plakaty wymagają kodu SPDpage.

```yaml
- Media:
    - Sonarr:
        widget:
          type: sonarr
          url: http://192.168.1.10:8989
          key: TWOJ_KLUCZ
          enableQueue: true
    - Kalendarz:
        widget:
          type: calendar
          view: agenda
          integrations:
            - type: sonarr
              service_group: Media
              service_name: Sonarr
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
