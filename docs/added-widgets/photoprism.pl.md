[English](photoprism.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# PhotoPrism

![PhotoPrism](images/photoprism.pl.webp)

Zdjęcia zrobione tego dnia w poprzednich latach, z rokiem na każdym. W dniu bez takich zdjęć losowe zdjęcia i filmy. Galeria sama wypełnia wolne miejsce na kaflu.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/photoprism/): adres, konto i liczby zostają te same.

## Co pokazuje

| Część             | Co pokazuje                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `albums`, `photos`, `videos`, `people`                                                                     |
| Kolejne liczby    | `favorites`, `review`, `places`, `countries`, `live`, `folders`, `archived`; widać je dopiero po włączeniu |
| Tego dnia         | zdjęcia z poprzednich lat, najpierw po jednym z każdego roku                                               |
| Losowe zdjęcia    | zdjęcia i filmy, w dniu bez wspomnień; film ma znak odtwarzania                                            |

Zdjęcia prywatne, zarchiwizowane i czekające na przejrzenie nigdy się nie pokazują.

## W SPDpage

1. Ustaw **Widget** na **PhotoPrism**, wpisz adres, nazwę użytkownika i hasło. Zamiast nich możesz podać hasło aplikacji jako klucz.
2. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - PhotoPrism:
        widget:
          type: photoprism
          url: http://192.168.1.10:2342
          username: admin
          password: TWOJE_HASLO
          extended: true
          showCount: 8 # opcjonalnie, najwyżej 10
```

Pole **Ile zdjęć i filmów pokazywać naraz** w formularzu (`showCount`) ustala, ile ich pokazuje kafel. **Automatycznie** pokazuje tyle, ile się zmieści.

**Pamiętaj:** zdjęcia widzi każdy, kto otworzy stronę.

## W oryginalnym Homepage

Liczby `albums`, `photos`, `videos` i `people` pochodzą z [widgetu PhotoPrism](https://gethomepage.dev/widgets/services/photoprism/) z Homepage: ta sama konfiguracja bez `extended`. Pozostałe liczby i zdjęcia wymagają kodu SPDpage.

**Zdjęcia** działają też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```
