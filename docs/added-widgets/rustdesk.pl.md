[English](rustdesk.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# RustDesk

![RustDesk](images/rustdesk.pl.webp)

Które komputery są online na Twoim serwerze [RustDesk](https://rustdesk.com). Kliknięcie otwiera RustDesk z tym komputerem. Działa także z darmowym serwerem, bez konta i klucza: kafel zadaje to samo pytanie, co aplikacja RustDesk dla swojej listy.

## W SPDpage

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

## W oryginalnym Homepage

RustDesk używa własnego protokołu, a nie HTTP, więc stan z serwera wymaga kodu SPDpage (patrz niżej). Bez niego działa skrót, który otwiera RustDesk z danym komputerem, i znacznik mówiący, czy komputer odpowiada na ping w Twojej sieci.

```yaml
- Komputery:
    - PC w biurze:
        icon: rustdesk.png
        href: rustdesk://123456789
        ping: 192.168.1.20
    - Laptop:
        icon: rustdesk.png
        href: rustdesk://987654321
        ping: 192.168.1.21
```

**Kafel ze zrzutu** działa też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage rustdesk
```

Konfiguracja jest wtedy taka jak w części **W SPDpage**.
