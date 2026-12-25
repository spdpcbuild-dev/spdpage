[English](integrations.md) | **Polski**

# Dodane integracje (widżety)

Z czym łączy się SPDpage poza widżetami z Homepage. Widżety samego Homepage opisuje jego [dokumentacja](https://gethomepage.dev/widgets/) (po angielsku).

| Integracja                                        | Gdzie widać             | Co daje                                               | Czego wymaga                        |
| ------------------------------------------------- | ----------------------- | ----------------------------------------------------- | ----------------------------------- |
| [Hosty z Beszela](#hosty-z-beszela)               | panel hostów            | procesor, pamięć, temperatura, czas pracy, każdy dysk | login i hasło                       |
| [Hosty z Glances](#hosty-z-glances)               | panel hostów            | to samo                                               | adres i login, jeśli jest ustawiony |
| [Stan dysków (SMART)](#stan-dysków-smart)         | panel hostów            | stan każdego dysku i objawy zbliżającej się awarii    | Beszel lub Scrutiny                 |
| [Pogoda po miejscowości](#pogoda-po-miejscowości) | wiersz pod nazwą strony | pogoda dla miejscowości znalezionej po nazwie         | niczego                             |
| [Powiadomienia](#powiadomienia)                   | ntfy, Discord, Telegram | wiadomości o hostach, temperaturach i dyskach         | temat, webhook lub bot              |

## Widgety

<a id="rozszerzone-kafle"></a>Każdy ma własną stronę, ze zrzutem i konfiguracją także dla oryginalnego Homepage: **[wszystkie dodane widgety](added-widgets/README.pl.md)**.

**Platformy gier**

- <a id="battlenet"></a>[Battle.net](added-widgets/battlenet.pl.md): Diablo III z bohaterem i ekwipunkiem, World of Warcraft, StarCraft II
- <a id="gog"></a>[GOG](added-widgets/gog.pl.md): gry, godziny, osiągnięcia, ostatnie gry
- <a id="riot"></a>[League of Legends](added-widgets/riot.pl.md): ranga, wygrane, ostatnie mecze
- <a id="nintendo"></a>[Nintendo Switch](added-widgets/nintendo.pl.md): w co się gra i jak długo
- <a id="psn"></a>[PlayStation Network](added-widgets/psn.pl.md): kto w co gra, trofea, PlayStation Plus, ostatnie gry
- <a id="retroachievements"></a>[RetroAchievements](added-widgets/retroachievements.pl.md): punkty, miejsce, gry na 100% i ukończone
- <a id="steam"></a>[Steam](added-widgets/steam.pl.md): kto w co gra, poziom, gry i czas gry
- <a id="wargaming"></a>[Wargaming](added-widgets/wargaming.pl.md): bitwy, wygrane i pojazdy w World of Tanks, Warships i Blitz
- <a id="xbox"></a>[Xbox](added-widgets/xbox.pl.md): kto w co gra, gamerscore, osiągnięcia, ostatnie gry

**Multimedia i zdjęcia**

- <a id="immich"></a>[Immich](added-widgets/immich.pl.md): zdjęcia z tego dnia z poprzednich lat
- <a id="jellyfin"></a>[Jellyfin / Emby](added-widgets/jellyfin.pl.md): co jest odtwarzane, z plakatami i postępem, ostatnio dodane
- <a id="plex"></a>[Plex](added-widgets/plex.pl.md): co jest odtwarzane, z plakatami i postępem, ostatnio dodane
- <a id="qbittorrent"></a>[qBittorrent](added-widgets/qbittorrent.pl.md): pobierania z postępem, oczekujące i ukończone

**Sieć i zdalny dostęp**

- <a id="netmap"></a>[NetMap](added-widgets/netmap.pl.md): urządzenia w sieci, aktywne i nieaktywne, opóźnienie
- <a id="rustdesk"></a>[RustDesk](added-widgets/rustdesk.pl.md): które komputery są online, z linkiem do połączenia

**Serwery, kontenery i kopie**

- <a id="dozzle"></a>[Dozzle](added-widgets/dozzle.pl.md): kontenery działające, niesprawne, z aktualizacją i najbardziej zajęte
- <a id="hbm"></a>[HBM](added-widgets/hbm.pl.md): kopie udane, z ostrzeżeniem i nieudane, alarmy
- <a id="portainer"></a>[Portainer](added-widgets/portainer.pl.md): wszystkie środowiska, kontenery wymagające uwagi, stacki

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
