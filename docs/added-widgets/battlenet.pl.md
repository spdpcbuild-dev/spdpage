[English](battlenet.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Battle.net

![Battle.net](images/battlenet.pl.webp)

Postać z World of Warcraft, profil Diablo III albo StarCraft II. Kafel korzysta z oficjalnego [Battle.net API](https://develop.battle.net) i tylko odczytuje. Blizzard nie udostępnia niczego o tym, kto jest online, ani z Diablo IV i Overwatch.

## W SPDpage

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

## W oryginalnym Homepage

Battle.net wymaga wymiany ID i sekretu na klucz ważny jeden dzień, czego `customapi` nie potrafi, więc ten kafel wymaga kodu SPDpage.

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage battlenet
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
