[English](nextcloud.md) | **Polski** · [Wszystkie dodane widgety](README.pl.md)

# Nextcloud

![Nextcloud](images/nextcloud.pl.webp)

Najbliższe wydarzenia z kalendarza i ostatnie zmiany w plikach, pod liczbami serwera.

To rozszerzony wygląd [widgetu z Homepage](https://gethomepage.dev/widgets/services/nextcloud/): adres, sposób logowania i liczby zostają te same.

## Co pokazuje

| Część                 | Co pokazuje                                                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liczby (`fields`)     | `freespace`, `activeusers`, `numfiles`, `numshares`                                                                                                               |
| Kolejne liczby        | `cpuload`, `memoryusage`, `users`, `activenow` (ostatnie 5 minut), `sharelinks`, `openlinks` (linki publiczne bez hasła), `dbsize`; widać je dopiero po włączeniu |
| Aktualizacje          | `newversion` (wersja, a obok nowsza), `appupdates` (aplikacje do aktualizacji); odczyt raz na godzinę, tylko po włączeniu                                         |
| Najbliższe wydarzenia | do trzech najbliższych wydarzeń z kalendarza, Nextcloud 30 i nowsze                                                                                               |
| Ostatnie zmiany       | kto dodał, zmienił albo usunął który plik, z aplikacji Aktywność                                                                                                  |

## W SPDpage

1. W Nextcloud otwórz **Ustawienia osobiste > Bezpieczeństwo** i utwórz hasło aplikacji.
2. Ustaw **Widget** na **Nextcloud**, wpisz adres, nazwę użytkownika i hasło aplikacji.
3. Liczby wymagają konta administratora. Jeśli Twoje nim nie jest, wpisz też jako klucz token z **Ustawienia administracyjne > System**: token otwiera liczby, a konto listy.
4. Ustaw **Wygląd kafla** na **Rozszerzony: listy i obrazki**.

```yaml
- Chmura:
    - Nextcloud:
        widget:
          type: nextcloud
          url: https://chmura.example.com
          username: TWOJ_UZYTKOWNIK
          password: TWOJE_HASLO_APLIKACJI
          key: TWOJ_TOKEN # opcjonalnie, do liczb
          extended: true
```

Sam token daje tylko liczby i aktualizacje.

**Pamiętaj:** wydarzenia i nazwy plików należą do konta wpisanego w kaflu i widzi je każdy, kto otworzy stronę.

## W oryginalnym Homepage

Liczby `cpuload`, `memoryusage`, `freespace`, `activeusers`, `numfiles` i `numshares` pochodzą z [widgetu Nextcloud](https://gethomepage.dev/widgets/services/nextcloud/) z Homepage: ta sama konfiguracja bez `extended`. Pozostałe liczby i listy wymagają kodu SPDpage.

**Listy** działają też w oryginalnym Homepage i jego forkach, po dodaniu kodu. Robi to [jedno polecenie](README.pl.md#ten-sam-wygląd-w-oryginalnym-homepage-albo-w-forku):

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```
