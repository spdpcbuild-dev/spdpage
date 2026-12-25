[English](nintendo.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Nintendo Switch

![Nintendo Switch](images/nintendo.pl.webp)

W co gra się teraz na Nintendo Switch, ile czasu zajęła ta gra i kiedy uruchomiono ją pierwszy raz. Nintendo nie ma publicznego API, więc kafel pyta serwer obecności [nxapi](https://github.com/samuelthomas2774/nxapi), projektu open source, i tylko odczytuje.

## W SPDpage

**1. Zdobądź adres obecności.** Zarejestruj się na <https://nxapi-auth.fancy.org.uk>, dodaj konto Nintendo Switch zgodnie z opisem i skopiuj adres `https://nxapi-presence.fancy.org.uk/api/presence/…`. Na konsoli pozwól wskazanemu tam znajomemu widzieć Twój status online. Serwer należy do osoby prywatnej i to przez niego przechodzi informacja, w co grasz; możesz też uruchomić nxapi u siebie i wpisać adres własnego serwera.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Nintendo Switch**, wpisz adres i zapisz.

```yaml
- Gry:
    - Nintendo Switch:
        widget:
          type: nintendo
          url: https://nxapi-presence.fancy.org.uk/api/presence/0123456789abcdef
          friends: https://…, https://… # opcjonalnie, adresy obecności innych osób
```

| Pole     | Znaczenie                             | Domyślnie |
| -------- | ------------------------------------- | --------- |
| `played` | czas spędzony w obecnej grze          | tak       |
| `first`  | kiedy pierwszy raz uruchomiono tę grę | tak       |
| `since`  | od kiedy trwa obecna gra              | tak       |

**Warto wiedzieć:** liczby dotyczą uruchomionej gry, więc gdy nikt nie gra, są kreski. Nintendo nie podaje historii gier.

## W oryginalnym Homepage

Przez widget `customapi`. Gdy nikt nie gra, dwa ostatnie pokazują kreski.

```yaml
- Gry:
    - Nintendo Switch:
        icon: nintendo-switch.png
        widget:
          type: customapi
          url: https://nxapi-presence.fancy.org.uk/api/presence/0123456789abcdef
          refreshInterval: 60000
          mappings:
            - field: friend.name
              label: Gracz
            - field: friend.presence.state
              label: Status
              remap:
                - value: PLAYING
                  to: Gra
                - value: ONLINE
                  to: Online
                - any: true
                  to: Offline
            - field: friend.presence.game.name
              label: Gra
            - field: friend.presence.game.totalPlayTime
              label: Czas w tej grze
              scale: 60
              format: duration
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage nintendo
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
