[English](retroachievements.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# RetroAchievements

![RetroAchievements](images/retroachievements.pl.webp)

Punkty, miejsce w rankingu, gry ukończone i zrobione na 100% oraz ostatnie gry z osiągnięciami. Kafel korzysta z oficjalnego [API RetroAchievements](https://api-docs.retroachievements.org) i tylko odczytuje.

## W SPDpage

**1. Pobierz klucz.** Zaloguj się, otwórz <https://retroachievements.org/settings> i skopiuj **Web API Key**. Jest darmowy i nie wygasa.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **RetroAchievements**, wpisz klucz i nazwę gracza, po czym zapisz.

```yaml
- Gry:
    - RetroAchievements:
        widget:
          type: retroachievements
          key: TWOJ_WEB_API_KEY
          player: Nazwa
          friends: all # opcjonalnie: all (obserwowani) albo nazwy po przecinku
          games: 3 # opcjonalnie, od 0 do 10
```

| Pole         | Znaczenie                       | Domyślnie |
| ------------ | ------------------------------- | --------- |
| `points`     | punkty w trybie hardcore        | tak       |
| `rank`       | miejsce w rankingu              | tak       |
| `mastered`   | gry ze wszystkimi osiągnięciami | tak       |
| `beaten`     | gry ukończone                   | tak       |
| `softcore`   | punkty w trybie softcore        | nie       |
| `truePoints` | RetroPoints, ważone trudnością  | nie       |

**Warto wiedzieć:** serwis nie podaje, kto gra teraz. Jeśli gra była widziana w ostatnich 10 minutach, kafel pokazuje, że ktoś gra.

## W oryginalnym Homepage

Przez widget `customapi`, bez obrazków:

```yaml
- Gry:
    - RetroAchievements:
        href: https://retroachievements.org/user/Nazwa
        widgets:
          - type: customapi
            url: https://retroachievements.org/API/API_GetUserSummary.php?u=Nazwa&g=0&a=0&y=TWOJ_WEB_API_KEY
            refreshInterval: 600000
            mappings:
              - field: TotalPoints
                label: Punkty
                format: number
              - field: Rank
                label: Miejsce
                format: number
          - type: customapi
            url: https://retroachievements.org/API/API_GetUserAwards.php?u=Nazwa&y=TWOJ_WEB_API_KEY
            refreshInterval: 3600000
            mappings:
              - field: MasteryAwardsCount
                label: Na 100%
              - field: BeatenHardcoreAwardsCount
                label: Ukończone
          - type: customapi
            url: https://retroachievements.org/API/API_GetUserRecentlyPlayedGames.php?u=Nazwa&c=5&y=TWOJ_WEB_API_KEY
            refreshInterval: 600000
            display: dynamic-list
            mappings:
              name: Title
              label: ConsoleName
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage retroachievements
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
