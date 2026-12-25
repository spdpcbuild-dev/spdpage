[English](psn.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# PlayStation Network

![PlayStation Network](images/psn.pl.webp)

PlayStation Network: kto jest online i w co gra, trofea, PlayStation Plus i ostatnio grane tytuły. Sony nie ma do tego publicznego API, więc kafel pyta te same adresy co aplikacja Sony na telefon, [opisane przez społeczność](https://andshrew.github.io/PlayStation-Trophies/). Tylko odczytuje. Sony nie wspiera takiego użycia i może je zmienić bez uprzedzenia, a wtedy kafel przestanie działać do czasu poprawki.

## W SPDpage

**1. Wybierz konto.** Klucz jest wart tyle, co hasło do konta, i trafia też do kopii ZIP. Bezpieczniej użyć osobnego, darmowego konta, które jest tylko w znajomych u graczy; gracza do pokazania wpisz wtedy w **Pokazywany gracz**. Z własnym kontem kafel działa od razu.

**2. Pobierz klucz.** Otwórz okno prywatne przeglądarki i zaloguj się na [playstation.com](https://www.playstation.com). W tym samym oknie otwórz <https://ca.account.sony.com/api/v1/ssocookie> i skopiuj 64 znaki po słowie `npsso`. Zamknij okno **bez wylogowania**: wylogowanie unieważnia klucz.

**3. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **PlayStation Network**, wklej klucz i zapisz.

```yaml
- Gry:
    - PlayStation:
        icon: playstation.png
        href: https://www.playstation.com
        widget:
          type: psn
          key: TWOJ_NPSSO
          player: OnlineID # opcjonalnie, inny gracz zamiast właściciela klucza
          friends: Name1, Name2 # opcjonalnie, albo all: wszyscy znajomi online
          games: 3 # opcjonalnie, od 0 do 10
          fields: ["level", "platinum", "trophies", "plus"] # opcjonalnie, do czterech
```

| Pole       | Znaczenie                                  | Domyślnie |
| ---------- | ------------------------------------------ | --------- |
| `level`    | poziom trofeów                             | tak       |
| `platinum` | platynowe trofea                           | tak       |
| `trophies` | wszystkie trofea                           | tak       |
| `plus`     | czy PlayStation Plus jest aktywny          | tak       |
| `progress` | postęp do następnego poziomu               | nie       |
| `gold`     | złote trofea; tak samo `silver` i `bronze` | nie       |
| `friends`  | ile osób z pola **friends** jest online    | nie       |

**Klucz działa ok. dwa miesiące.** Kafel przypomina tydzień wcześniej i ma link do pobrania nowego. PlayStation nie podaje wieku klucza, więc SPDpage liczy od dnia, w którym zobaczył go pierwszy raz (zapis w `config/spdpage/psn.json`, bez samego klucza).

**Gdy nie działa:** nowy klucz z tego samego konta unieważnia poprzedni, więc jedno konto nie obsłuży Home Assistanta i SPDpage dwoma różnymi kluczami. Kreski zamiast liczb oznaczają, że gracz ich nie udostępnia: na konsoli trzeba pozwolić znajomym je widzieć. Dane są pobierane raz na minutę, niezależnie od liczby przeglądarek; PlayStation pozwala na 300 zapytań w 15 minut.

## W oryginalnym Homepage

Sony nie ma publicznego API. Klucz trzeba co godzinę wymieniać na nowy, czego `customapi` nie potrafi, więc ten kafel wymaga kodu SPDpage.

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage psn
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
