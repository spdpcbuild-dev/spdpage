[English](immich.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Immich

![Immich](images/immich.pl.webp)

Sześć zdjęć zrobionych tego dnia w poprzednich latach, z rokiem na każdym. W dniu bez takich zdjęć sześć losowych.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/immich/): adres, klucz i liczby zostają te same.

## Co pokazuje

| Część             | Co pokazuje                                                      |
| ----------------- | ---------------------------------------------------------------- |
| Liczby (`fields`) | `users`, `photos`, `videos`, `storage`                           |
| Tego dnia         | sześć zdjęć z poprzednich lat, najpierw po jednym z każdego roku |
| Losowe zdjęcia    | sześć, w dniu bez wspomnień                                      |

## W SPDpage

1. Zaloguj się do Immich jako administrator, otwórz **Ustawienia konta > Klucze API** i utwórz klucz. Nadaj mu wszystkie uprawnienia albo tylko te: `server.statistics` dla liczb oraz `memory.read`, `asset.read` i `asset.view` dla zdjęć.
2. Ustaw **Widget** na **Immich**, wpisz adres i klucz, a `version` ustaw na `2` (Immich 1.118 i nowsze).
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Immich:
        widget:
          type: immich
          url: http://192.168.1.10:2283
          key: TWOJ_KLUCZ
          version: 2
          extended: true
```

**Pamiętaj:** zdjęcia należą do właściciela klucza i widzi je każdy, kto otworzy stronę.

## W oryginalnym Homepage

Liczby pochodzą z [widgetu Immich](https://gethomepage.dev/widgets/services/immich/) z Homepage: ta sama konfiguracja bez `extended`. Homepage nie ma widgetu pokazującego obrazki spod adresu z kluczem, więc zdjęcia wymagają kodu SPDpage.

```yaml
- Media:
    - Immich:
        icon: immich.png
        href: http://192.168.1.10:2283
        widget:
          type: immich
          url: http://192.168.1.10:2283
          key: TWOJ_KLUCZ
          version: 2
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
