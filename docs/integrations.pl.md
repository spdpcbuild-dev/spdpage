[English](integrations.md) | **Polski**

# Dodane integracje (widżety)

Z czym łączy się SPDpage poza widżetami z Homepage. Widżety samego Homepage opisuje jego [dokumentacja](https://gethomepage.dev/widgets/) (po angielsku).

| Integracja                                        | Gdzie widać             | Co daje                                                        | Czego wymaga                        |
| ------------------------------------------------- | ----------------------- | -------------------------------------------------------------- | ----------------------------------- |
| [HBM](#hbm)                                       | kafel usługi            | kopie: udane, z ostrzeżeniem, nieudane; alarmy                 | klucz API                           |
| [NetMap](#netmap)                                 | kafel usługi            | urządzenia w sieci: wszystkie, aktywne, nieaktywne; opóźnienie | klucz API                           |
| [Hosty z Beszela](#hosty-z-beszela)               | panel hostów            | procesor, pamięć, temperatura, czas pracy, każdy dysk          | login i hasło                       |
| [Hosty z Glances](#hosty-z-glances)               | panel hostów            | to samo                                                        | adres i login, jeśli jest ustawiony |
| [Stan dysków (SMART)](#stan-dysków-smart)         | panel hostów            | stan każdego dysku i objawy zbliżającej się awarii             | Beszel lub Scrutiny                 |
| [Pogoda po miejscowości](#pogoda-po-miejscowości) | wiersz pod nazwą strony | pogoda dla miejscowości znalezionej po nazwie                  | niczego                             |
| [Powiadomienia](#powiadomienia)                   | ntfy, Discord, Telegram | wiadomości o hostach, temperaturach i dyskach                  | temat, webhook lub bot              |

## Widżety usług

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
