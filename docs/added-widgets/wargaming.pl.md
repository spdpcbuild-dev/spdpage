[English](wargaming.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Wargaming

![Wargaming](images/wargaming.pl.webp)

World of Tanks, World of Warships i World of Tanks Blitz: bitwy, procent wygranych, średnie obrażenia, ranking oraz ostatnio grane pojazdy z Twoim procentem wygranych w każdym. Kafel korzysta z oficjalnego [Wargaming.net Public API](https://developers.wargaming.net) i tylko odczytuje.

## W SPDpage

**1. Pobierz ID aplikacji.** Zaloguj się na <https://developers.wargaming.net/applications/> kontem Wargaming i dodaj aplikację (**Add application**). Wpisz dowolną nazwę, np. `SPDpage`, wybierz typ **Mobile**, naciśnij **Add** i skopiuj ID aplikacji. Nie wybieraj typu **Server**: działa on tylko z wpisanych tam adresów, a adres domowy często się zmienia.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Wargaming.net**, wpisz ID, wybierz grę i region, wpisz nick i zapisz. Dla drugiej gry dodaj drugi skrót z tym samym ID. W polu **Ikona gry** wybierzesz oryginalną ikonę; zmienia się ona razem z wybraną grą. Twój serwer pobiera ją raz z oficjalnej strony i zapisuje u siebie.

```yaml
- Gry:
    - World of Tanks:
        widget:
          type: wargaming
          key: TWOJE_ID_APLIKACJI
          game: wot # wot, wows albo wotb
          region: eu # eu, com albo asia
          player: Nick
          friends: Nick1, Nick2 # opcjonalnie
          games: 3 # opcjonalnie, od 0 do 10
          fields: ["battles", "wins", "damage", "rating"] # opcjonalnie, do czterech
```

| Pole       | Znaczenie                                                                        | Domyślnie |
| ---------- | -------------------------------------------------------------------------------- | --------- |
| `battles`  | bitwy (w Warships losowe)                                                        | tak       |
| `wins`     | procent wygranych                                                                | tak       |
| `damage`   | średnie obrażenia w bitwie                                                       | tak       |
| `rating`   | ranking osobisty w World of Tanks, poziom służby w Warships; Blitz go nie podaje | tak       |
| `frags`    | zniszczeni przeciwnicy na bitwę                                                  | nie       |
| `survived` | procent bitew, które udało się przeżyć                                           | nie       |

**Warto wiedzieć:** Wargaming podaje, kiedy ktoś grał ostatnio, a nie czy gra teraz, dlatego nie ma zielonej kropki. World of Tanks nie podaje daty dla każdego czołgu, więc kafel pokazuje **najczęściej grane**; Warships i Blitz pokazują **ostatnio grane**. Profil ukryty w Warships daje kreski.

## W oryginalnym Homepage

Bez pojazdów i procentów, przez widget `customapi`. Potrzebny jest numer konta: otwórz ten adres w przeglądarce, z własnym ID aplikacji i nickiem, i skopiuj `account_id`:

```text
https://api.worldoftanks.eu/wot/account/list/?application_id=TWOJE_ID_APLIKACJI&type=exact&search=TwojNick
```

```yaml
- Gry:
    - World of Tanks:
        href: https://worldoftanks.eu
        widget:
          type: customapi
          url: https://api.worldoftanks.eu/wot/account/info/?application_id=TWOJE_ID_APLIKACJI&account_id=500000000
          refreshInterval: 600000
          mappings: # numer konta jest też w każdym polu
            - field: data.500000000.statistics.all.battles
              label: Bitwy
              format: number
            - field: data.500000000.statistics.all.wins
              label: Wygrane
              format: number
            - field: data.500000000.global_rating
              label: Ranking
              format: number
            - field: data.500000000.last_battle_time
              label: Ostatnia bitwa
              scale: 1000
              format: relativeDate
```

Dla **World of Warships** użyj `https://api.worldofwarships.eu/wows/account/info/` i `statistics.pvp` zamiast `statistics.all`; w miejscu `global_rating` jest `leveling_tier`. Dla **Blitz** użyj `https://api.wotblitz.eu/wotb/account/info/`. W innych regionach zamiast `.eu` jest `.com` albo `.asia`.

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage wargaming
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
