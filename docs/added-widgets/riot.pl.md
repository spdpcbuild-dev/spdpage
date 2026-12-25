[English](riot.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Riot Games

![Riot Games](images/riot.pl.webp)

League of Legends: ranga, punkty ligowe, procent wygranych, poziom i ostatnie mecze z bohaterami; dla znajomych także to, czy są w meczu. Kafel korzysta z oficjalnego [Riot Games API](https://developer.riotgames.com) i tylko odczytuje.

## W SPDpage

**1. Pobierz klucz.** Zaloguj się na <https://developer.riotgames.com>. Klucz deweloperski z pierwszej strony działa **24 godziny**, akurat na próbę. Na stałe naciśnij **Register Product**, wybierz **Personal API Key** i opisz zastosowanie w jednym zdaniu; Riot zatwierdza go ręcznie, co może potrwać kilka dni.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Riot Games**, wpisz klucz, Riot ID z końcówką (`Nazwa#TAG`) i region, po czym zapisz.

```yaml
- Gry:
    - League of Legends:
        widget:
          type: riot
          key: RGAPI-…
          player: Nazwa#TAG
          region: eun1 # eun1, euw1, na1, br1, la1, la2, tr1, ru, me1, kr, jp1, oc1, sg2, tw2, vn2
          friends: Name#TAG, Name#TAG # opcjonalnie
          games: 3 # opcjonalnie, od 0 do 10
```

| Pole      | Znaczenie                                  | Domyślnie |
| --------- | ------------------------------------------ | --------- |
| `rank`    | ranga Solo/Duo                             | tak       |
| `lp`      | punkty ligowe                              | tak       |
| `winRate` | procent wygranych w Solo/Duo w tym sezonie | tak       |
| `level`   | poziom konta                               | tak       |
| `matches` | mecze Solo/Duo w tym sezonie               | nie       |
| `flex`    | ranga Flex                                 | nie       |

**Warto wiedzieć:** Riot podaje, kto jest w meczu, a nie kto jest online, dlatego znajomi poza meczem pokazują rangę. Znajomi muszą grać w tym samym regionie. Valoranta nie ma: Riot nie udostępnia jego statystyk kluczom osobistym.

SPDpage nie jest wspierany przez Riot Games i nie wyraża poglądów ani opinii Riot Games.

## W oryginalnym Homepage

Ranga, przez widget `customapi`. Potrzebny jest Twój **PUUID**: na [tej stronie](https://developer.riotgames.com/apis#account-v1/GET_getByRiotId) wpisz nazwę i końcówkę, naciśnij **Execute request** i skopiuj `puuid`. Jest związany z kluczem, więc dla klucza innej aplikacji trzeba go skopiować ponownie.

```yaml
- Gry:
    - League of Legends:
        icon: league-of-legends.png
        widgets:
          - type: customapi
            url: https://eun1.api.riotgames.com/lol/league/v4/entries/by-puuid/TWOJ_PUUID
            headers:
              X-Riot-Token: RGAPI-TWOJ-KLUCZ
            refreshInterval: 600000
            mappings: # 0 to pierwsza kolejka, w której masz rangę, 1 druga
              - field: 0.queueType
                label: Kolejka
                remap:
                  - value: RANKED_SOLO_5x5
                    to: Solo/Duo
                  - value: RANKED_FLEX_SR
                    to: Flex
              - field: 0.tier
                label: Ranga
              - field: 0.rank
                label: Dywizja
              - field: 0.leaguePoints
                label: Punkty ligowe
          - type: customapi
            url: https://eun1.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/TWOJ_PUUID
            headers:
              X-Riot-Token: RGAPI-TWOJ-KLUCZ
            refreshInterval: 3600000
            mappings:
              - field: summonerLevel
                label: Poziom
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage riot
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
