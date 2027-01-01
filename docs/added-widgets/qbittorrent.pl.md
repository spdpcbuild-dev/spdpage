[English](qbittorrent.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# qBittorrent

![qBittorrent](images/qbittorrent.pl.webp)

Do sześciu pobierań z paskiem postępu, rozmiarem, prędkością i pozostałym czasem, potem oczekujące; niżej trzy ostatnio ukończone.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/qbittorrent/): adres, klucz i liczby zostają te same.

## Co pokazuje

| Część             | Co pokazuje                                                                            |
| ----------------- | -------------------------------------------------------------------------------------- |
| Liczby (`fields`) | `leech`, `download`, `seed`, `upload`                                                  |
| Pobierane         | do sześciu: pobrany i cały rozmiar, prędkość, pozostały czas, postęp; potem oczekujące |
| Ostatnio pobrane  | trzy, z czasem i rozmiarem                                                             |

## W SPDpage

1. W qBittorrent otwórz **Opcje > Interfejs WWW** i sprawdź nazwę użytkownika i hasło.
2. Ustaw **Widget** na **qBittorrent** i wpisz adres interfejsu WWW, nazwę użytkownika i hasło.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - qBittorrent:
        widget:
          type: qbittorrent
          url: http://192.168.1.10:8080
          username: nazwa
          password: haslo
          extended: true
          downloadsBy: progress # opcjonalnie, na początku speed
```

Pole **Kolejność pobieranych, najwyższe u góry** w formularzu (`downloadsBy`) ustawia na górze pobierania najszybsze (`speed`) albo najbardziej ukończone (`progress`). Oba malejąco.

## W oryginalnym Homepage

[Widget qBittorrent](https://gethomepage.dev/widgets/services/qbittorrent/) z Homepage ma własną listę pobierań:

```yaml
- Media:
    - qBittorrent:
        icon: qbittorrent.png
        href: http://192.168.1.10:8080
        widget:
          type: qbittorrent
          url: http://192.168.1.10:8080
          username: nazwa
          password: haslo
          enableLeechProgress: true
          enableLeechSize: true
```

Pobrany już rozmiar, oczekujące i ostatnio ukończone wymagają kodu SPDpage.

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.

Przy pięciu włączonych wartościach wąski kafel pokazuje Pobierane, Ukończone i Udostępniane w trzech równych kolumnach, a niżej Pobieranie i Wysyłanie w dwóch równych kolumnach.
