[English](xbox.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Xbox

![Xbox](images/xbox.pl.webp)

Kto jest online i w co gra, gamerscore, osiągnięcia i ostatnio grane tytuły z godzinami. Microsoft nie udostępnia takiego API osobom prywatnym, więc kafel pyta [OpenXBL](https://xbl.io), nieoficjalną bramkę, i tylko odczytuje.

## W SPDpage

**1. Pobierz klucz.** Zaloguj się na <https://xbl.io/console> kontem Microsoft i utwórz klucz API. Darmowy plan daje 150 zapytań na godzinę; kafel zadaje ich około 50, bez względu na liczbę otwartych przeglądarek, więc jeden klucz wystarcza na dwa kafle. Klucz otwiera konto Xbox, z którego powstał, a informacja, w co grasz, przechodzi przez OpenXBL; bezpieczniejsze jest osobne darmowe konto, które jest tylko znajomym graczy.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Xbox**, wpisz klucz i zapisz. Bez podania gracza kafel pokazuje właściciela klucza.

```yaml
- Gry:
    - Xbox:
        widget:
          type: xbox
          key: TWOJ_KLUCZ_OPENXBL
          player: Gamertag # opcjonalnie
          friends: all # opcjonalnie: all albo gamertagi po przecinku
          games: 3 # opcjonalnie, od 0 do 10
```

| Pole            | Znaczenie                                     | Domyślnie |
| --------------- | --------------------------------------------- | --------- |
| `score`         | Gamerscore                                    | tak       |
| `achievements`  | zdobyte osiągnięcia                           | tak       |
| `games`         | gry kiedykolwiek uruchomione                  | tak       |
| `friendsOnline` | znajomi online, tylko gdy ustawiono `friends` | tak       |

**Warto wiedzieć:** obecność odświeża się co 3 minuty, a gry co 15. Znajomi to zawsze znajomi właściciela klucza. Niektóre gry nie podają godzin.

## W oryginalnym Homepage

Gamerscore i ostatnie gry, przez widget `customapi`. Potrzebny jest Twój **XUID**, czyli numer konta: to pierwsze `id` w odpowiedzi `https://xbl.io/api/v2/account`, którą wywołasz w [konsoli OpenXBL](https://xbl.io/console).

```yaml
- Gry:
    - Xbox:
        icon: xbox.png
        href: https://www.xbox.com
        widgets:
          - type: customapi
            url: https://xbl.io/api/v2/search/TwojGamertag
            headers:
              X-Authorization: TWOJ_KLUCZ_OPENXBL
              Accept: application/json
            refreshInterval: 3600000 # darmowy plan daje 150 zapytań na godzinę, a pyta każda otwarta przeglądarka
            mappings:
              - field: people.0.gamertag
                label: Gracz
              - field: people.0.gamerScore
                label: Gamerscore
                format: number
          - type: customapi
            url: https://xbl.io/api/v2/player/titleHistory/2533270000000000
            headers:
              X-Authorization: TWOJ_KLUCZ_OPENXBL
              Accept: application/json
            refreshInterval: 3600000
            display: dynamic-list
            mappings:
              items: titles
              name: name
              label: titleHistory.lastTimePlayed
              format: relativeDate
              limit: 5
```

Jeśli są same kreski, OpenXBL opakował odpowiedź: wpisz `content.people.0.gamertag`, `content.people.0.gamerScore` i `content.titles`.

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage xbox
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
