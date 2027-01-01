[English](dozzle.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Dozzle

![Dozzle](images/dozzle.pl.webp)

Kontenery ze wszystkich hostów, które widzi [Dozzle](https://dozzle.dev): ile działa, które się zatrzymały lub są niesprawne, które mają nowszy obraz i które są najbardziej zajęte. Kafel tylko odczytuje: niczego nie uruchamia, nie zatrzymuje ani nie aktualizuje.

## W SPDpage

W SPDpage otwórz **Edytuj**, wybierz lub dodaj skrót, w polu **Widget** ustaw **Dozzle**, wpisz adres i wybierz **Uwierzytelnianie**. Jeśli Dozzle używa własnego logowania `simple`, wybierz **Login i hasło** i uzupełnij oba wymagane pola. Opcję **Bez logowania** wybieraj wyłącznie przy anonimowym dostępie do Dozzle, a następnie zapisz. Zapisane hasło pozostaje bez zmian, chyba że je zastąpisz lub wybierzesz dostęp anonimowy.

```yaml
- Narzędzia:
    - Dozzle:
        widget:
          type: dozzle
          url: http://192.168.1.10:8080
          authMode: simple # simple lub none
          username: nazwa # wymagany w trybie simple
          password: haslo # wymagane w trybie simple
          list: all # opcjonalnie: all, attention, none
```

| Pole        | Znaczenie                              | Domyślnie |
| ----------- | -------------------------------------- | --------- |
| `running`   | działające kontenery                   | tak       |
| `stopped`   | zatrzymane                             | tak       |
| `unhealthy` | niezdrowe, restartujące się lub martwe | tak       |
| `updates`   | z nowszym obrazem                      | tak       |
| `total`     | wszystkie kontenery                    | nie       |

`list: all` pokazuje trzy listy, `attention` tylko dwie pierwsze, a `none` zostawia same liczby.

| Lista              | Co pokazuje                                                                   |
| ------------------ | ----------------------------------------------------------------------------- |
| Wymagają uwagi     | kontenery niezdrowe, restartujące się, martwe i zatrzymane, z hostem i czasem |
| Dostępne aktualizacje | kontenery z nowszym obrazem, z wersjami                                       |
| Najbardziej zajęte | kontenery najmocniej obciążające procesor, z pamięcią                         |

**Warto wiedzieć:** liczba aktualizacji pochodzi ze sprawdzania, które robi sam Dozzle; gdy jest tam wyłączone, zostaje 0. Logowanie przez inną usługę (OIDC, proxy) nie jest obsługiwane.

## W oryginalnym Homepage

Dozzle wysyła listę jako strumień zdarzeń, którego `customapi` nie odczyta, więc ten kafel wymaga kodu SPDpage (patrz niżej). Niezdrowe i zatrzymane kontenery można zamiast tego pokazać z [Portainera](portainer.pl.md#w-oryginalnym-homepage), a stan pojedynczego kontenera przez [integrację z Dockerem](https://gethomepage.dev/configs/docker/) samego Homepage:

```yaml
- Narzędzia:
    - Dozzle:
        icon: dozzle.png
        href: http://192.168.1.10:8080
        server: my-docker # nazwa z docker.yaml
        container: dozzle
        showStats: true
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage dozzle
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
