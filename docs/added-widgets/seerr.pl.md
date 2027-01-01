[English](seerr.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Seerr

![Seerr](images/seerr.pl.webp)

Prośby czekające na zgodę i ostatnie prośby, z plakatem, osobą i tym, co się z nimi stało.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/seerr/): adres, klucz i liczby zostają te same. Pojawia się w SPDpage 1.0.8.

## Co pokazuje

| Część             | Co pokazuje                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `pending` (oczekujące), `approved` (zaakceptowane), `available` (dostępne), `completed` (ukończone), `processing` (w trakcie), `issues` (zgłoszenia); do czterech |
| Czekają na zgodę  | do sześciu próśb: plakat, tytuł, rok, sezony, kto prosi i od kiedy                                                                                                |
| Ostatnie prośby   | do sześciu ze stanem: w toku, częściowo dostępne, dostępne, odrzucone albo nieudane. Odświeżane co minutę                                                         |
| Kontrolka stanu   | niewidoczna, gdy dane przychodzą; pojawia się, gdy klucz jest odrzucony albo aplikacja nie odpowiada; po naciśnięciu widać wiek ostatniego odczytu                |

## W SPDpage

1. W Seerr otwórz **Settings > General** i skopiuj **API Key**.
2. W formularzu skrótu ustaw **Widget** na **Seerr**, wpisz adres, np. `http://192.168.1.10:5055`, i klucz.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Seerr:
        widget:
          type: seerr
          url: http://192.168.1.10:5055
          key: TWOJ_KLUCZ
          extended: true
```

**Warto wiedzieć:** `type: overseerr` i `type: jellyseerr` działają tak samo. Plakaty daje Seerr, gdy ma włączone **Enable Image Caching**, a w innym razie serwer SPDpage pobiera je z TMDB, tak jak robi to Seerr. Kafel tylko odczytuje: zgody udziela się w Seerr.

## W oryginalnym Homepage

Liczby pochodzą z [widgetu Seerr](https://gethomepage.dev/widgets/services/seerr/) z Homepage: użyj tej samej konfiguracji bez `extended`. Tytuły i plakaty wymagają kodu SPDpage, bo na liście próśb Seerr podaje tylko ich numery.

```yaml
- Media:
    - Seerr:
        widget:
          type: seerr
          url: http://192.168.1.10:5055
          key: TWOJ_KLUCZ
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.

Edytor udostępnia wszystkie sześć przełączników także dla istniejących aliasów `overseerr` i `jellyseerr`, bez zmiany danych dostępowych ani zapisanego typu.
