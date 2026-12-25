[English](steam.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Steam

![Steam](images/steam.pl.webp)

Kto jest online na Steamie i w co gra, poziom, liczba gier, czas gry i ostatnio grane tytuły. Kafel korzysta z oficjalnego [Steam Web API](https://steamcommunity.com/dev) i tylko odczytuje.

## W SPDpage

**1. Pobierz klucz.** Zaloguj się na <https://steamcommunity.com/dev/apikey>. Jako domenę wpisz cokolwiek, np. `localhost`. Steam daje klucze tylko kontom, które coś kupiły i mają Steam Guard w telefonie. Klucz nie wygasa; nie udostępniaj go nikomu.

**2. Pokaż gry.** W Steamie otwórz **Edytuj profil > Ustawienia prywatności** i ustaw **Mój profil** oraz **Szczegóły gier** na **Publiczne**. Bez tego kafel pokaże kreski. Dla listy znajomych ustaw też **Lista znajomych** na **Publiczne**.

**3. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Steam**, wpisz klucz i adres profilu i zapisz.

```yaml
- Gry:
    - Steam:
        icon: steam.png
        href: https://store.steampowered.com
        widget:
          type: steam
          key: TWOJ_KLUCZ_STEAM
          player: https://steamcommunity.com/id/name # albo SteamID
          friends: all # opcjonalnie: wszyscy znajomi online albo nazwy po przecinku
          games: 3 # opcjonalnie, od 0 do 10
          fields: ["level", "games", "played", "lately"] # opcjonalnie, do czterech
```

| Pole       | Znaczenie                               | Domyślnie |
| ---------- | --------------------------------------- | --------- |
| `level`    | poziom Steam                            | tak       |
| `games`    | liczba posiadanych gier                 | tak       |
| `played`   | czas gry we wszystkie gry               | tak       |
| `lately`   | czas gry w ostatnich dwóch tygodniach   | tak       |
| `progress` | postęp do następnego poziomu            | nie       |
| `friends`  | ile osób z pola **friends** jest online | nie       |

**Gdy nie działa:** komunikat „Steam nie przyjmuje klucza” oznacza klucz skopiowany niecały albo unieważniony. Gdy nie znaleziono gracza, wpisz cały adres profilu. Dane są pobierane raz na minutę, niezależnie od liczby przeglądarek; Steam pozwala na 100 000 zapytań dziennie.

## W oryginalnym Homepage

Bez obrazków i znajomych, przez widget `customapi`. Potrzebny jest Twój **SteamID**, 17 cyfr: w Steamie otwórz **Szczegóły konta**, jest pod Twoją nazwą.

```yaml
- Gry:
    - Steam:
        icon: steam.png
        href: https://steamcommunity.com/profiles/76561190000000000
        widgets:
          - type: customapi # kim jesteś, czy jesteś online i w co grasz
            url: https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=TWOJ_KLUCZ_STEAM&steamids=76561190000000000
            refreshInterval: 60000
            mappings:
              - field: response.players.0.personaname
                label: Gracz
              - field: response.players.0.personastate
                label: Status
                remap:
                  - value: 0
                    to: Offline
                  - value: 1
                    to: Online
                  - any: true
                    to: Zaraz wraca
              - field: response.players.0.gameextrainfo
                label: Gra w
          - type: customapi # poziom
            url: https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?key=TWOJ_KLUCZ_STEAM&steamid=76561190000000000
            refreshInterval: 3600000
            mappings:
              - field: response.player_level
                label: Poziom
          - type: customapi # liczba gier
            url: https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=TWOJ_KLUCZ_STEAM&steamid=76561190000000000&include_played_free_games=1
            refreshInterval: 3600000
            mappings:
              - field: response.game_count
                label: Gry
          - type: customapi # grane w ostatnich dwóch tygodniach
            url: https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=TWOJ_KLUCZ_STEAM&steamid=76561190000000000
            refreshInterval: 3600000
            display: dynamic-list
            mappings:
              items: response.games
              name: name
              label: playtime_2weeks
              suffix: min
              limit: 5
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage steam
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
