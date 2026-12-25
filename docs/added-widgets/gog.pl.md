[English](gog.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# GOG

![GOG](images/gog.pl.webp)

Liczba gier, godziny, osiągnięcia i ostatnio grane tytuły. Klucz nie jest potrzebny. GOG nie ma do tego publicznego API, więc kafel czyta publiczną stronę profilu; gdy GOG ją zmieni, kafel może nie działać do czasu poprawki.

## W SPDpage

**1. Otwórz profil dla wszystkich.** Zaloguj się, otwórz <https://www.gog.com/account/settings/privacy> i pozwól wszystkim widzieć profil, gry i czas gry. Sprawdź w oknie prywatnym: `https://www.gog.com/u/TwojaNazwa`.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **GOG**, wpisz nazwę i zapisz.

```yaml
- Gry:
    - GOG:
        widget:
          type: gog
          player: Nazwa
          friends: Name1, Name2 # opcjonalnie
          games: 3 # opcjonalnie, od 0 do 10
```

| Pole           | Znaczenie           | Domyślnie |
| -------------- | ------------------- | --------- |
| `games`        | posiadane gry       | tak       |
| `played`       | godziny gry         | tak       |
| `achievements` | zdobyte osiągnięcia | tak       |

**Warto wiedzieć:** godziny liczą się tylko dla gier uruchamianych przez GOG Galaxy. Dane odświeżają się co 15 minut, a GOG nie podaje, kto jest online.

## W oryginalnym Homepage

Tylko ostatnio grane gry, przez widget `customapi`. Czas jest zapisany pod numerem Twojego konta: otwórz w przeglądarce adres z `url` i skopiuj cyfry stojące po `"stats":{`.

```yaml
- Gry:
    - GOG:
        href: https://www.gog.com/u/Nazwa
        widget:
          type: customapi
          url: https://www.gog.com/u/Nazwa/games/stats?sort=recent_playtime&order=desc&page=1
          headers:
            User-Agent: Mozilla/5.0
          refreshInterval: 3600000
          display: dynamic-list
          mappings:
            items: _embedded.items
            name: game.title
            label: stats.40000000000000000.playtime # numer Twojego konta; czas jest w minutach
            scale: 60
            format: duration
            limit: 5
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage gog
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
