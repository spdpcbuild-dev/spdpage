[English](integrations.md) | **Polski**

# Dodane integracje (widżety)

Z czym łączy się SPDpage poza widżetami z Homepage. Widżety samego Homepage opisuje jego [dokumentacja](https://gethomepage.dev/widgets/) (po angielsku).

| Integracja                                        | Gdzie widać             | Co daje                                                               | Czego wymaga                        |
| ------------------------------------------------- | ----------------------- | --------------------------------------------------------------------- | ----------------------------------- |
| [HBM](#hbm)                                       | kafel usługi            | kopie: udane, z ostrzeżeniem, nieudane; alarmy                        | klucz API                           |
| [NetMap](#netmap)                                 | kafel usługi            | urządzenia w sieci: wszystkie, aktywne, nieaktywne; opóźnienie        | klucz API                           |
| [PSN](#psn)                                       | kafel usługi            | PlayStation Network: kto w co gra, trofea, ostatnie gry               | klucz z przeglądarki                |
| [Steam](#steam)                                   | kafel usługi            | kto w co gra, poziom, gry i czas gry                                  | darmowy klucz API                   |
| [Wargaming](#wargaming)                           | kafel usługi            | World of Tanks, Warships i Blitz: bitwy, wygrane, pojazdy             | darmowe ID aplikacji                |
| [Battle.net](#battlenet)                          | kafel usługi            | World of Warcraft, Diablo III, StarCraft II                           | darmowy Client ID i sekret          |
| [Xbox](#xbox)                                     | kafel usługi            | kto w co gra, gamerscore, osiągnięcia, ostatnie gry                   | darmowy klucz OpenXBL               |
| [RetroAchievements](#retroachievements)           | kafel usługi            | punkty, miejsce, gry ukończone i zrobione na 100%                     | darmowy klucz API                   |
| [Riot](#riot)                                     | kafel usługi            | League of Legends: ranga, wygrane, ostatnie mecze                     | darmowy klucz API                   |
| [Nintendo](#nintendo)                             | kafel usługi            | Nintendo Switch: w co się gra i jak długo                             | adres z nxapi                       |
| [GOG](#gog)                                       | kafel usługi            | gry, godziny, osiągnięcia, ostatnie gry                               | brak, publiczny profil              |
| [Dozzle](#dozzle)                                 | kafel usługi            | kontenery: działające, niesprawne, z aktualizacją, najbardziej zajęte | brak albo login                     |
| [RustDesk](#rustdesk)                             | kafel usługi            | które komputery są online, z linkiem do połączenia                    | brak                                |
| [Hosty z Beszela](#hosty-z-beszela)               | panel hostów            | procesor, pamięć, temperatura, czas pracy, każdy dysk                 | login i hasło                       |
| [Hosty z Glances](#hosty-z-glances)               | panel hostów            | to samo                                                               | adres i login, jeśli jest ustawiony |
| [Stan dysków (SMART)](#stan-dysków-smart)         | panel hostów            | stan każdego dysku i objawy zbliżającej się awarii                    | Beszel lub Scrutiny                 |
| [Pogoda po miejscowości](#pogoda-po-miejscowości) | wiersz pod nazwą strony | pogoda dla miejscowości znalezionej po nazwie                         | niczego                             |
| [Powiadomienia](#powiadomienia)                   | ntfy, Discord, Telegram | wiadomości o hostach, temperaturach i dyskach                         | temat, webhook lub bot              |

## Widżety usług

### Jak dodać widget

Te same kroki dla każdego widgetu poniżej:

1. Naciśnij **ołówek** na dole strony. Przy pierwszej zmianie na danym urządzeniu strona pyta o hasło edycji.
2. Otwórz sekcję i wybierz skrót albo naciśnij **Dodaj skrót**.
3. Wpisz nazwę i adres. **Dobierz ikonę** znajdzie ikonę sama.
4. W polu **Widget** wybierz ten, którego potrzebujesz. Pod spodem pojawią się jego pola, podpowiedź, skąd wziąć klucz, i link do tej strony.
5. W **Pokazywane dane** zaznacz do czterech liczb. Gdy nic nie zaznaczysz, widget pokaże swoje zwykłe.
6. Naciśnij **Zapisz**.

**Gdy nie działa:** adres musi być osiągalny z kontenera SPDpage, więc wpisz adres serwera w sieci, a nie `localhost`. Klucze zostają na serwerze; zapisany klucz widać tylko jako **Zapisane** i można go zmienić, ale nie odczytać. **Cofnij ostatnią zmianę** pod ołówkiem cofa każdą zmianę kafli.

### HBM

[HBM](https://github.com/spdpcbuild-dev/hbm) (HomeLab Backup Manager) wykonuje i pilnuje kopii Borg z wielu maszyn.

**1. Utwórz klucz.** W HBM otwórz **Ustawienia > Homepage**, wygeneruj klucz i od razu go skopiuj: widać go tylko wtedy. Pozwala jedynie odczytać poniższe liczby, bez nazw maszyn i plików.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót do HBM, w polu **Widget** wybierz **HBM**, wpisz adres i klucz, zapisz.

```yaml
- Kopie:
    - HBM:
        icon: https://hbm.example.com/icons/hbm.png
        href: https://hbm.example.com
        widget:
          type: hbm
          url: https://hbm.example.com
          key: twoj_klucz_api
          fields: ["passed", "warning", "failed", "alarms"] # opcjonalnie
```

Domyślnie widać kopie udane (`passed`), z ostrzeżeniem (`warning`) i nieudane (`failed`) z liczby dni ustawionej na pulpicie HBM oraz alarmy (`alarms`). Dostępne są też `hosts`, `queued` i `schedules`.

**Gdy nie działa:** `url` to adres samego HBM, bez `/api`. Błąd 401 oznacza zły albo unieważniony klucz: wygeneruj nowy.

### NetMap

[NetMap](https://github.com/xoriin/NetMap) prowadzi mapę i spis urządzeń w sieci oraz sprawdza, które odpowiadają. SPDpage wymaga wersji NetMapa z kluczami API (zgodność sprawdzona z kodem 1.8.3).

**1. Utwórz klucz.** W NetMapie otwórz **Profile > API keys**, utwórz klucz i od razu go skopiuj: widać go tylko wtedy. Klucz ma prawa swojego właściciela, więc najlepiej założyć osobnego użytkownika z rolą **Viewer**, która pozwala tylko odczytywać.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót do NetMapa, w polu **Widget** wybierz **NetMap**, wpisz adres i klucz, zapisz.

To samo w `services.yaml`:

```yaml
- Sieć:
    - NetMap:
        icon: netmap.png
        href: http://192.168.1.10:8080
        widget:
          type: netmap
          url: http://192.168.1.10:8080
          key: nm_twoj_klucz_api
          fields: ["total", "online", "offline", "latency"] # opcjonalnie
```

| Pole        | Znaczenie                                      | Domyślnie |
| ----------- | ---------------------------------------------- | --------- |
| `total`     | wszystkie urządzenia w spisie, bez wyłączonych | tak       |
| `online`    | urządzenia, które odpowiadają                  | tak       |
| `offline`   | urządzenia, które nie odpowiadają              | tak       |
| `latency`   | średni czas odpowiedzi z ostatniej godziny     | tak       |
| `unhealthy` | urządzenia w innym stanie, niż oczekuje NetMap | nie       |
| `paused`    | urządzenia ze wstrzymanym sprawdzaniem         | nie       |

**Gdy nie działa:** `url` to adres samego NetMapa, bez `/api`. Klucz unieważniony, wygasły albo skopiowany nie w całości daje błąd 401: utwórz nowy. NetMap pozwala na 120 zapytań na minutę dla klucza, to z dużym zapasem wystarcza.

### PSN

PlayStation Network: kto jest online i w co gra, trofea, PlayStation Plus i ostatnio grane tytuły. Sony nie ma do tego publicznego API, więc kafel pyta te same adresy co aplikacja Sony na telefon, [opisane przez społeczność](https://andshrew.github.io/PlayStation-Trophies/). Tylko odczytuje. Sony nie wspiera takiego użycia i może je zmienić bez uprzedzenia, a wtedy kafel przestanie działać do czasu poprawki.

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

### Steam

Kto jest online na Steamie i w co gra, poziom, liczba gier, czas gry i ostatnio grane tytuły. Kafel korzysta z oficjalnego [Steam Web API](https://steamcommunity.com/dev) i tylko odczytuje.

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

### Wargaming

World of Tanks, World of Warships i World of Tanks Blitz: bitwy, procent wygranych, średnie obrażenia, ranking oraz ostatnio grane pojazdy z Twoim procentem wygranych w każdym. Kafel korzysta z oficjalnego [Wargaming.net Public API](https://developers.wargaming.net) i tylko odczytuje.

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

### Battle.net

Postać z World of Warcraft, profil Diablo III albo StarCraft II. Kafel korzysta z oficjalnego [Battle.net API](https://develop.battle.net) i tylko odczytuje. Blizzard nie udostępnia niczego o tym, kto jest online, ani z Diablo IV i Overwatch.

**1. Pobierz Client ID i sekret.** Zaloguj się na <https://develop.battle.net/access/clients>, utwórz klienta (dowolna nazwa, jako adres może być `http://localhost`) i skopiuj **Client ID** oraz **Client Secret**. Konto musi mieć włączony Battle.net Authenticator.

**2. Dodaj widżet.** W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Battle.net**, wpisz oba i gracza. Sposób zapisu gracza wskazuje grę:

| Gra               | Gracz                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| World of Warcraft | `Nazwa-Realm` albo adres postaci, `https://worldofwarcraft.blizzard.com/…/character/eu/realm/nazwa` |
| Diablo III        | `Nazwa#1234`, czyli BattleTag                                                                       |
| StarCraft II      | adres profilu, `https://starcraft2.blizzard.com/…/profile/2/1/1234567`                              |

```yaml
- Gry:
    - World of Warcraft:
        widget:
          type: battlenet
          clientId: TWOJ_CLIENT_ID
          clientSecret: TWOJ_CLIENT_SECRET
          player: Nazwa-Realm
          region: eu # eu, us, kr albo tw
          friends: Druga-Realm, Trzecia-Realm # opcjonalnie, inni z tej samej gry; w Diablo III Nazwa#1234
          games: 3 # opcjonalnie, długość listy, od 0 do 10
```

| Gra               | Liczby (`fields`)                                                                                                                    | Lista                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| World of Warcraft | `level`, `itemLevel` (przedmioty), `achievements` (punkty), `mythic` (ocena Mythic+)                                                 | najlepsze klucze Mythic+ w tym tygodniu                                                              |
| Diablo III        | `paragon`, `rift` (najwyższa głęboka szczelina solo), `elites` i `monsters` (zabite), `heroes`, `season` (paragon w sezonie), `acts` | ostatnio grany bohater z obrażeniami, wytrzymałością, umiejętnościami i ekwipunkiem, potem pozostali |
| StarCraft II      | `league` (1 na 1), `matches`, `seasonMatches`, `points` (osiągnięcia)                                                                | ostatnie mecze                                                                                       |

W Diablo III nazwa ostatnio granego bohatera otwiera jego stronę w serwisie gry. Najedź na umiejętność lub przedmiot, żeby zobaczyć nazwę; kolor ramki oznacza jakość.

Liczby należące do innej gry są zastępowane tymi, które ma gra tego gracza.

**Gdy nie działa:** Blizzard zapomina postacie, którymi dawno nikt nie grał: wystarczy raz zalogować się do gry. Profil Diablo III pojawia się po zagraniu bohaterem online.

### Xbox

Kto jest online i w co gra, gamerscore, osiągnięcia i ostatnio grane tytuły z godzinami. Microsoft nie udostępnia takiego API osobom prywatnym, więc kafel pyta [OpenXBL](https://xbl.io), nieoficjalną bramkę, i tylko odczytuje.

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

### RetroAchievements

Punkty, miejsce w rankingu, gry ukończone i zrobione na 100% oraz ostatnie gry z osiągnięciami. Kafel korzysta z oficjalnego [API RetroAchievements](https://api-docs.retroachievements.org) i tylko odczytuje.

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

### Riot

League of Legends: ranga, punkty ligowe, procent wygranych, poziom i ostatnie mecze z bohaterami; dla znajomych także to, czy są w meczu. Kafel korzysta z oficjalnego [Riot Games API](https://developer.riotgames.com) i tylko odczytuje.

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

### Nintendo

W co gra się teraz na Nintendo Switch, ile czasu zajęła ta gra i kiedy uruchomiono ją pierwszy raz. Nintendo nie ma publicznego API, więc kafel pyta serwer obecności [nxapi](https://github.com/samuelthomas2774/nxapi), projektu open source, i tylko odczytuje.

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

### GOG

Liczba gier, godziny, osiągnięcia i ostatnio grane tytuły. Klucz nie jest potrzebny. GOG nie ma do tego publicznego API, więc kafel czyta publiczną stronę profilu; gdy GOG ją zmieni, kafel może nie działać do czasu poprawki.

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

### Dozzle

Kontenery ze wszystkich hostów, które widzi [Dozzle](https://dozzle.dev): ile działa, które się zatrzymały lub są niesprawne, które mają nowszy obraz i które są najbardziej zajęte. Kafel tylko odczytuje: niczego nie uruchamia, nie zatrzymuje ani nie aktualizuje.

W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Dozzle**, wpisz adres i zapisz. Login i hasło są potrzebne tylko wtedy, gdy Dozzle o nie pyta (logowanie `simple`).

```yaml
- Narzędzia:
    - Dozzle:
        widget:
          type: dozzle
          url: http://192.168.1.10:8080
          username: nazwa # opcjonalnie
          password: haslo # opcjonalnie
          list: all # opcjonalnie: all, attention, none
```

| Pole        | Znaczenie                              | Domyślnie |
| ----------- | -------------------------------------- | --------- |
| `running`   | działające kontenery                   | tak       |
| `stopped`   | zatrzymane                             | tak       |
| `unhealthy` | niezdrowe, restartujące się lub martwe | tak       |
| `updates`   | z nowszym obrazem                      | tak       |
| `total`     | wszystkie kontenery                    | nie       |

**Warto wiedzieć:** liczba aktualizacji pochodzi ze sprawdzania, które robi sam Dozzle; gdy jest tam wyłączone, zostaje 0. Logowanie przez inną usługę (OIDC, proxy) nie jest obsługiwane.

### RustDesk

Które komputery są online na Twoim serwerze [RustDesk](https://rustdesk.com). Kliknięcie otwiera RustDesk z tym komputerem. Działa także z darmowym serwerem, bez konta i klucza: kafel zadaje to samo pytanie, co aplikacja RustDesk dla swojej listy.

W polu **Widget** ustaw **RustDesk**, wpisz adres serwera ID (`hbbs`) i numery urządzeń, jeśli chcesz, to z nazwami.

```yaml
- Narzędzia:
    - RustDesk:
        widget:
          type: rustdesk
          url: 192.168.1.10
          devices: PC=123456789, Laptop=987654321
```

| Pole      | Znaczenie                         | Domyślnie |
| --------- | --------------------------------- | --------- |
| `online`  | komputery online                  | tak       |
| `offline` | komputery offline                 | tak       |
| `devices` | wszystkie na liście               | tak       |
| `relay`   | czy przekaźnik (`hbbr`) odpowiada | tak       |

**Warto wiedzieć:** SPDpage potrzebuje dostępu do portów 21115 i 21117. Wpisz adres serwera w sieci, nie `localhost`: stamtąd serwer spodziewa się własnej konsoli. Darmowy serwer nie podaje nazw ani listy urządzeń, dlatego numery trzeba wpisać. Widzi je każdy, kto otworzy stronę; połączenie i tak wymaga hasła komputera.

## Rozszerzone kafle

Część widżetów Homepage ma tu drugi wygląd. W formularzu skrótu ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**; adres i klucz zostają te same. W YAML-u to jedna linia, `extended: true`, którą oryginalna Homepage pomija.

| Widżet               | Co dochodzi                                                                                                                                     |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Plex, Jellyfin, Emby | co jest odtwarzane, z plakatem, osobą, postępem i pozostałym czasem; ostatnio dodane tytuły                                                     |
| qBittorrent          | pobierania z paskiem postępu, prędkością i pozostałym czasem; ostatnio ukończone                                                                |
| Immich               | zdjęcia z tego dnia w poprzednich latach albo kilka losowych. Klucz potrzebuje uprawnień `memory.read`, `asset.read` i `asset.view`             |
| Portainer            | wszystkie środowiska z liczbą działających i wszystkich kontenerów, stackami i rozmiarem obrazów; kontenery wymagające uwagi; zatrzymane stacki |

Obrazki przechodzą przez SPDpage, więc klucze nigdy nie trafiają do przeglądarki. Zdjęcia i tytuły widzi każdy, kto może otworzyć stronę.

### Plex

Co jest odtwarzane, z plakatem, osobą, urządzeniem, postępem i pozostałym czasem, oraz czy Plex transkoduje; niżej ostatnio dodane tytuły.

1. W Plex Web otwórz dowolny tytuł i wybierz **Get Info > View XML**. Adres strony, która się otworzy, kończy się na `X-Plex-Token=`; to, co dalej, jest kluczem.
2. W formularzu skrótu ustaw **Widget** na **Plex**, wpisz adres serwera, np. `http://192.168.1.10:32400`, i klucz.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Plex:
        widget:
          type: plex
          url: http://192.168.1.10:32400
          key: TWOJ_TOKEN
          extended: true
```

### Jellyfin

To samo dla Jellyfin i Emby. Zwykła lista odtwarzania jest wtedy wyłączona, więc nic nie pokazuje się podwójnie.

1. W Jellyfin otwórz **Panel > Klucze API** i dodaj klucz; w Emby **Settings > API Keys**.
2. Ustaw **Widget** na **Jellyfin** albo **Emby**, wpisz adres i klucz. Dla Jellyfin 10.12 i nowszych ustaw `version` na `2`.
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Jellyfin:
        widget:
          type: jellyfin
          url: http://192.168.1.10:8096
          key: TWOJ_KLUCZ
          version: 2 # Jellyfin 10.12 i nowsze
          extended: true
```

### qBittorrent

Do sześciu pobierań z paskiem postępu, rozmiarem, prędkością i pozostałym czasem, potem oczekujące; niżej trzy ostatnio ukończone.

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
```

### Immich

Sześć zdjęć zrobionych tego dnia w poprzednich latach, z rokiem na każdym. W dniu bez takich zdjęć sześć losowych.

1. Zaloguj się do Immich jako administrator, otwórz **Ustawienia konta > Klucze API** i utwórz klucz. Nadaj mu wszystkie uprawnienia albo tylko te: `server.statistics` dla liczb oraz `memory.read`, `asset.read` i `asset.view` dla zdjęć.
2. Ustaw **Widget** na **Immich**, wpisz adres i klucz, a `version` ustaw na `2` (Immich 1.118 i nowsze).
3. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Media:
    - Immich:
        widget:
          type: immich
          url: http://192.168.1.10:2283
          key: TWOJ_KLUCZ
          version: 2
          extended: true
```

**Pamiętaj:** zdjęcia należą do właściciela klucza i widzi je każdy, kto otworzy stronę.

### Portainer

Wszystkie środowiska tego Portainera z liczbą działających i wszystkich kontenerów, stackami i rozmiarem obrazów; niżej kontenery niezdrowe, restartujące się lub zatrzymane oraz zatrzymane stacki.

1. W Portainerze otwórz **My account > Access tokens**, dodaj token i od razu go skopiuj: widać go tylko wtedy. Kafel widzi te środowiska, które widzi właściciel tokenu.
2. Otwórz środowisko i odczytaj jego numer z adresu: w `#!/2/docker/dashboard` jest to `2`. Liczby u góry kafla dotyczą właśnie jego.
3. Ustaw **Widget** na **Portainer** i wpisz adres, numer jako `env` oraz token.
4. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Narzędzia:
    - Portainer:
        widget:
          type: portainer
          url: https://192.168.1.10:9443
          env: 2
          key: ptr_TWOJ_TOKEN
          extended: true
```

**Warto wiedzieć:** darmowe wydanie Portainera nie podaje, które obrazy mają aktualizację; robi to kafel [Dozzle](#dozzle). Własny certyfikat, jak na porcie 9443, jest akceptowany.

## Strony dla domowników

Prosta strona pod własnym adresem, np. `http://192.168.1.10:2233/dom`: nazwa, zegar, pogoda, wyszukiwarka i duże kafle. Bez edycji, hostów i komunikatów o błędach. Tworzysz ją w przeglądarce: **Edytuj > Strony dla domowników > Dodaj stronę**. Mieści się 10 stron, każda z własną nazwą, motywem i tapetą.

- **Co pokazuje**, wybierasz przełącznikami przy każdym kaflu i zakładce: **Tutaj** daje go na tę stronę, **Główna** zostawia na głównej. To, co wyłączysz w kolumnie Główna, widać tylko tutaj.
- **Liczby i listy na kaflach** można wyłączyć; zostaje wtedy sama ikona z nazwą.
- **Przeniesienie z innej instancji Homepage:** otwórz zapisaną stronę w edytorze, potem **Import z innej instancji Homepage** i wybierz naraz jej pliki `services.yaml`, `bookmarks.yaml` i `settings.yaml`. Kafel o tym samym adresie lub nazwie zostanie tylko włączony, a reszta dodana wyłącznie dla tej strony. Przechodzą też nazwa strony, ikony sekcji i tło z adresem internetowym; obrazy ze starego folderu `images` trzeba wgrać ponownie.
- **Pogoda** pochodzi z widżetów nagłówka, więc musi tam być.

To prostszy widok, a nie blokada: kto zna główny adres, nadal go otworzy. W plikach są to dwie linie przy kaflu, `showOn: dom` i `onMain: false`, oraz `spdpage/pages.json`; kopia zapasowa je zabiera.

## Panel hostów

Oba źródła ustawia się w **Edytuj > Hosty i dyski > Dodaj host**. Hostów może być do 10, a każdy jest zawsze widoczny albo schowany pod przyciskiem **Pozostałe hosty**. Gdy host nie odpowiada, strona podaje powód.

### Hosty z Beszela

Dla maszyn, które pilnuje już hub [Beszel](https://beszel.dev/). Niczego nie trzeba instalować.

1. **Źródło danych:** Beszel. **Adres:** strona Beszela, np. `http://192.168.1.10:8090`.
2. **Użytkownik** i **Hasło** konta w Beszelu. Konto logowane tylko przez GitHuba lub Google nie ma hasła, więc załóż zwykłe i udostępnij mu system.
3. **Nazwa systemu w Beszelu**, dokładnie taka, jaką pokazuje Beszel.
4. **Dyski:** puste pole pokazuje wszystkie.

```yaml
# hosts.yaml
- Mini PC:
    type: beszel
    url: http://192.168.1.10:8090
    username: ja@example.com
    password: TWOJE_HASLO
    system: minipc
    disks: # opcjonalnie, pod nazwami z Beszela
      - /
      - path: Filmy
        group: Dyski USB
```

Agent Beszela zgłasza tylko dysk systemowy, dopóki nie dopiszesz w nim pozostałych. W Dockerze podłącz folder z każdego dysku, z nazwą do wyświetlenia po podwójnym podkreśleniu, i uruchom agenta ponownie:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Filmy:ro
```

Gdy agent działa jako usługa systemowa, ustaw `EXTRA_FILESYSTEMS=/mnt/disk1__Filmy`. Więcej w [dokumentacji Beszela](https://beszel.dev/guide/additional-disks) (po angielsku).

### Hosty z Glances

Dla dowolnej maszyny, na której działa [Glances](https://github.com/nicolargo/glances) w trybie serwera:

```bash
docker run -d --name glances --restart unless-stopped \
  --network host --pid host \
  -v /:/rootfs:ro \
  -e GLANCES_OPT="-w" \
  nicolargo/glances:latest
```

Potem dodaj host ze **Źródłem danych:** Glances i adresem `http://IP-MASZYNY:61208`.

```yaml
# hosts.yaml
- Raspberry Pi:
    type: glances
    url: http://192.168.1.11:61208
    version: 4
    disks: # opcjonalnie
      - path: /rootfs
        name: System
```

Glances pokazuje dane systemu każdemu, kto ma dostęp do tego portu, więc nie wystawiaj go do internetu.

### Stan dysków (SMART)

Pod woluminami każdy host może pokazywać swoje dyski: sprawny, objawy awarii albo awaria, z temperaturą i godzinami pracy. Objawy awarii to liczniki, które w zdrowym dysku stoją na zerze (sektory realokowane, oczekujące i nieodczytywalne, błędy nie do naprawienia i błędy nośnika), wyczerpane bloki zapasowe oraz zużycie od 90%. Ostrzegają przed kłopotem, ale ich brak nie gwarantuje, że dysk przetrwa, więc kopia zapasowa i tak jest potrzebna.

SPDpage nie może sam zapytać dysków, więc bierze odczyty z jednego z tych źródeł:

**Beszel** pokazuje je samoczynnie dla hostów odczytywanych z Beszela, gdy jego agent ma dostęp do dysków ([instrukcja Beszela](https://beszel.dev/guide/smart-data), po angielsku):

```yaml
# compose agenta Beszela na tej maszynie
services:
  beszel-agent:
    image: henrygd/beszel-agent:alpine # zwykły obraz nie ma smartctl; -intel i -nvidia mają
    devices:
      - /dev/sda:/dev/sda
      - /dev/nvme0:/dev/nvme0
    cap_add:
      - SYS_RAWIO # SATA
      - SYS_ADMIN # NVMe
```

Dla maszyny lokalnej albo hosta z Glances otwórz go w **Edytuj > Hosty i dyski** i w polu **Stan dysków (SMART)** wybierz **Z Beszela**, a potem podaj nazwę systemu w Beszelu. Używany jest login pierwszego hosta z Beszela.

**[Scrutiny](https://github.com/AnalogJ/scrutiny)** działa dla maszyny lokalnej i hostów z Glances: wybierz **Ze Scrutiny** i wpisz adres, np. `http://192.168.1.10:8080`. Gdy Scrutiny pilnuje kilku maszyn, dodaj identyfikator hosta ustawiony w jego kolektorze. Sprawdzone tylko na danych testowych.

```yaml
# hosts.yaml
- NAS:
    type: local
    smart: beszel # albo scrutiny; "hide" przy hoście z Beszela chowa dyski
    smartSystem: nas # nazwa w Beszelu albo identyfikator hosta w Scrutiny
    # smartUrl: http://192.168.1.10:8080 # tylko Scrutiny
```

## Widżety nagłówka

### Pogoda po miejscowości

Same widżety pogody pochodzą z Homepage. SPDpage dodaje wyszukiwanie miejscowości, więc nie trzeba znać współrzędnych. **Edytuj > Widgety nagłówka > Dodaj widget nagłówka**, wybierz **Pogoda (Open-Meteo, bez klucza)**, wpisz miejscowość, naciśnij **Szukaj**, stuknij właściwą i zapisz. Nazwy pochodzą z [Open-Meteo](https://open-meteo.com/) i GeoNames, więc do wyszukiwania SPDpage potrzebuje internetu.

## Powiadomienia

**Edytuj > Powiadomienia** wysyła wiadomość, gdy host przestaje odpowiadać, temperatura lub dysk przekracza próg, SMART zgłasza dysk z objawami awarii oraz gdy wszystko wraca do normy. Dopóki nie włączysz kanału, nic nie jest wysyłane. Przycisk testu sprawdza kanał przed zapisaniem.

| Kanał                             | Czego potrzeba                                                                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ntfy](https://ntfy.sh/)          | adres serwera, temat i token dostępu, jeśli temat jest chroniony. Na publicznym ntfy.sh temat może czytać każdy, kto zna jego nazwę                            |
| [Discord](https://discord.com/)   | adres webhooka: ustawienia kanału > **Integracje > Webhooki > Nowy webhook > Kopiuj adres URL webhooka**                                                       |
| [Telegram](https://telegram.org/) | token bota od [@BotFather](https://t.me/BotFather) (`/newbot`) i identyfikator czatu. Najpierw napisz do swojego bota, inaczej nie będzie mógł pisać do ciebie |

Ustawienia są w `config/spdpage/alerts.json`, do odczytu tylko dla użytkownika kontenera. Tokeny nie trafiają do przeglądarki.
