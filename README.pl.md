[English](README.md) | **Polski**

<img src="public/spdpage/logo.svg" width="96" alt="">

# SPDpage

Własna strona startowa dla homelabu: motywy, edycja z przeglądarki i monitoring wielu maszyn.

SPDpage to **zmodyfikowana wersja [Homepage](https://github.com/gethomepage/homepage)**, wydzielona z wydania 2.11.0 w dniu 24.12.2026. To niezależny projekt, niezwiązany z autorami Homepage i przez nich nie firmowany. Zobacz [NOTICE.md](NOTICE.md) (po angielsku).

> Przechodzisz z Homepage? Najpierw skopiuj folder `config`. Powrót to zmiana jednej linii.

![SPDpage z motywem Nebula](docs/screenshots/desktop-nebula.webp)

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/mobile-orbit.webp" alt="Orbit"><br>Orbit</td>
    <td width="25%"><img src="docs/screenshots/mobile-services.webp" alt="Usługi"><br>Usługi</td>
    <td width="25%"><img src="docs/screenshots/mobile-settings-theme.webp" alt="Ustawienia"><br>Ustawienia</td>
    <td width="25%"><img src="docs/screenshots/mobile-editor-shortcut.webp" alt="Edycja skrótu"><br>Edycja skrótu</td>
  </tr>
</table>

[Wszystkie zrzuty ekranu](docs/screenshots.md): motywy, style ikon, ustawienia i formularze, na komputerze i telefonie. Dane na zrzutach są zmyślone.

## Co dodaje

- **Motywy** z podglądem na żywo: Nebula, Orbit, Aurora, Glass, Sahara albo oryginalny wygląd. Motyw to folder z kolorami, tapetą i ikonami.
- **Edycja w przeglądarce:** skróty, opcje widżetów usług z Homepage, sekcje, zakładki, hosty i całe pliki. Zapis trafia do tych samych plików YAML i można go cofnąć.
- **Panel hostów:** do 10 maszyn z procesorem, pamięcią, temperaturą, czasem pracy i dyskami, odczytywanych lokalnie, z [Beszela](https://beszel.dev/) albo z [Glances](https://github.com/nicolargo/glances). Zobacz [Monitoring wielu maszyn](#monitoring-wielu-maszyn).
- **Wykresy** z ostatnich 24 godzin albo na żywo dla każdego hosta: procesor, pamięć i temperatura
- **Stan dysków (SMART)** z objawami zbliżającej się awarii, z Beszela albo Scrutiny
- **Powiadomienia** przez ntfy, Discorda lub Telegrama, gdy host nie odpowiada, jest gorący, kończy się miejsce albo psuje się dysk
- **Przeciąganie** kafli i sekcji myszą lub palcem
- **Notatki** na stronie, z polami do odhaczania
- **Formularze zamiast YAML-a** dla pogody (wyszukiwanie miejscowości), zegara, wyszukiwarki i ustawień strony, z linkami do stron, które wydają klucze API
- **Sześć języków:** polski, angielski, niemiecki, hiszpański, francuski i włoski, do wyboru w ustawieniach
- **Około 4900 ikon aplikacji** w obrazie, dobieranych automatycznie do nowego skrótu
- **Kopia zapasowa** i przywracanie w jednym pliku ZIP; hasła i klucze tylko zaszyfrowane i tylko na życzenie. Opcjonalna kopia automatyczna z wybraną liczbą zachowywanych plików
- Zakładki jako przyciski z listą nad hostami lub pod nimi albo klasycznie na dole strony
- Własna tapeta, zwijane sekcje, układ dopasowany do telefonu i komputera

Dotychczasowa konfiguracja Homepage działa bez zmian. Szczegóły: [docs/spdpage.md](docs/spdpage.md) (po angielsku).

## Instalacja

Potrzebny jest Docker na 64-bitowym komputerze lub serwerze (amd64) albo na 64-bitowej płytce ARM, np. Raspberry Pi 4 lub 5 (arm64).

**1.** Utwórz folder, a w nim plik `compose.yaml`:

```yaml
services:
  spdpage:
    image: ghcr.io/spdpcbuild-dev/spdpage:latest
    container_name: spdpage
    restart: unless-stopped
    ports:
      - 2233:3000
    environment:
      SPDPAGE_ALLOWED_HOSTS: 192.168.1.10:2233 # adres, który wpisujesz w przeglądarce
    volumes:
      - ./config:/app/config
      # - ./icons:/app/public/icons # własne ikony
      # - /mnt/data:/mnt/data:ro # dysk do pokazania w panelu hostów
      # - /var/run/docker.sock:/var/run/docker.sock:ro # stan kontenerów, zobacz docs/configs/docker.md
```

Strona działa na porcie **2233**. Żeby użyć innego, zmień w `ports` liczbę przed dwukropkiem; 3000 za nim zostaje.

`SPDPAGE_ALLOWED_HOSTS` musi zawierać każdy adres, pod którym otwierasz stronę, razem z portem, po przecinku: `192.168.1.10:2233,home.example.com`. Inaczej strona odpowie „Host validation failed”. Każda zmienna z Homepage działa z oboma początkami, `SPDPAGE_` i `HOMEPAGE_`, więc starszego pliku compose nie trzeba zmieniać. Do wersji 0.9.9 działa tylko `HOMEPAGE_`.

**2.** Uruchom:

```bash
docker compose up -d
```

W Portainerze: **Stacks > Add stack**, wklej plik, zamiast `./config` i `./icons` podaj pełne ścieżki i kliknij **Deploy the stack**.

**3.** Otwórz `http://192.168.1.10:2233`. Na dole strony ołówek otwiera edytor, a koło zębate wygląd i język. Przy pierwszej zmianie **ustawiasz hasło edycji: zrób to od razu**, bo do tego czasu może je ustawić każdy, kto otworzy stronę.

Bez Compose:

```bash
docker pull ghcr.io/spdpcbuild-dev/spdpage:latest
docker run -d --name spdpage --restart unless-stopped -p 2233:3000 \
  -e SPDPAGE_ALLOWED_HOSTS=192.168.1.10:2233 \
  -v /sciezka/do/config:/app/config \
  ghcr.io/spdpcbuild-dev/spdpage:latest
```

### Przejście z Homepage

Zrób kopię folderu `config`, a potem zmień w pliku compose tylko linię `image` na `ghcr.io/spdpcbuild-dev/spdpage:latest`. Dotychczasowy port zostaje. Żeby wrócić, zmień ją z powrotem.

### Aktualizacja

```bash
docker compose pull && docker compose up -d
```

W Portainerze: **Stacks**, Twój stack, **Editor**, **Update the stack** z włączonym **Re-pull image**.

`latest` to zawsze najnowsza wersja. Żeby zostać przy jednej, podaj jej numer, np. `ghcr.io/spdpcbuild-dev/spdpage:1.0.5`.

**„No such image”** oznacza, że Docker ma zakaz pobierania: usuń z pliku compose linię `pull_policy: never` albo zmień ją na `pull_policy: always`. Pasuje tylko do obrazu, który budujesz samodzielnie.

### Konfiguracja

Wszystko da się ustawić w przeglądarce, ale pliki w folderze `config` można też pisać ręcznie. Brakujące SPDpage utworzy sam.

```yaml
# settings.yaml
title: Mój homelab
language: pl
```

```yaml
# services.yaml
- Media:
    - Jellyfin:
        icon: jellyfin.png
        href: http://192.168.1.10:8096
        description: Filmy i seriale
        widget:
          type: jellyfin
          url: http://192.168.1.10:8096
          key: TWOJ_KLUCZ_API
```

```yaml
# bookmarks.yaml
- Programowanie:
    - GitHub:
        - icon: github.png
          href: https://github.com/
```

```yaml
# widgets.yaml
- search:
    provider: duckduckgo
    target: _blank
- openmeteo:
    label: Warszawa
    latitude: 52.23
    longitude: 21.01
    units: metric
```

```yaml
# hosts.yaml
- Serwer:
    type: local
    disks:
      - /
      - path: /mnt/dane
        name: Filmy
- Mini PC:
    type: beszel
    url: http://192.168.1.10:8090
    username: ja@example.com
    password: TWOJE_HASLO
    system: minipc
```

Wszystkie opcje (po angielsku): [docs/spdpage.md](docs/spdpage.md) dla dodatków SPDpage i [dokumentacja Homepage](https://gethomepage.dev/configs/) dla reszty.

## Dodane integracje (widżety)

Poza widżetami z Homepage SPDpage dodaje:

### Platformy gier

- [**Battle.net**](docs/added-widgets/battlenet.pl.md): Diablo III z bohaterem i ekwipunkiem, World of Warcraft, StarCraft II
- [**GOG**](docs/added-widgets/gog.pl.md): gry, godziny, osiągnięcia, ostatnie gry
- [**League of Legends**](docs/added-widgets/riot.pl.md): ranga, wygrane, ostatnie mecze
- [**Nintendo Switch**](docs/added-widgets/nintendo.pl.md): w co się gra i jak długo
- [**PlayStation Network**](docs/added-widgets/psn.pl.md): kto w co gra, trofea, PlayStation Plus, ostatnie gry
- [**RetroAchievements**](docs/added-widgets/retroachievements.pl.md): punkty, miejsce, gry na 100% i ukończone
- [**Steam**](docs/added-widgets/steam.pl.md): kto w co gra, poziom, gry i czas gry
- [**Wargaming**](docs/added-widgets/wargaming.pl.md): bitwy, wygrane i pojazdy w World of Tanks, Warships i Blitz
- [**Xbox**](docs/added-widgets/xbox.pl.md): kto w co gra, gamerscore, osiągnięcia, ostatnie gry

### Multimedia i zdjęcia

- [**Immich**](docs/added-widgets/immich.pl.md) (rozszerzony wygląd): zdjęcia z tego dnia z poprzednich lat
- [**Jellyfin / Emby**](docs/added-widgets/jellyfin.pl.md) (rozszerzony wygląd): co jest odtwarzane, z plakatami i postępem, ostatnio dodane
- [**Plex**](docs/added-widgets/plex.pl.md) (rozszerzony wygląd): co jest odtwarzane, z plakatami i postępem, ostatnio dodane
- [**qBittorrent**](docs/added-widgets/qbittorrent.pl.md) (rozszerzony wygląd): pobierania z postępem, oczekujące i ukończone

### Sieć i zdalny dostęp

- [**NetMap**](docs/added-widgets/netmap.pl.md): urządzenia w sieci, aktywne i nieaktywne, opóźnienie
- [**RustDesk**](docs/added-widgets/rustdesk.pl.md): które komputery są online, z linkiem do połączenia

### Serwery, kontenery i kopie

- [**Dozzle**](docs/added-widgets/dozzle.pl.md): kontenery działające, niesprawne, z aktualizacją i najbardziej zajęte
- [**HBM**](docs/added-widgets/hbm.pl.md): kopie udane, z ostrzeżeniem i nieudane, alarmy
- [**Portainer**](docs/added-widgets/portainer.pl.md) (rozszerzony wygląd): wszystkie środowiska, kontenery wymagające uwagi, stacki

### Hosty i dyski

- [**Hosty z Beszela**](docs/integrations.pl.md#hosty-z-beszela): procesor, pamięć, temperatura, czas pracy i każdy dysk
- [**Hosty z Glances**](docs/integrations.pl.md#hosty-z-glances): to samo co z Beszela, dla maszyn z Glances
- [**Stan dysków (SMART)**](docs/integrations.pl.md#stan-dysków-smart): stan każdego dysku i objawy zbliżającej się awarii

### Sama strona

- [**Pogoda po miejscowości**](docs/integrations.pl.md#pogoda-po-miejscowości): bez współrzędnych i bez klucza
- [**Powiadomienia**](docs/integrations.pl.md#powiadomienia): ntfy, Discord lub Telegram, o hostach, temperaturach i dyskach
- [**Strony dla domowników**](docs/integrations.pl.md#strony-dla-domowników): prosta strona pod własnym adresem, z dużymi kaflami do wyboru

**[Wszystkie dodane widgety](docs/added-widgets/README.pl.md)** mają zrzuty, instrukcje krok po kroku i konfigurację także dla oryginalnego Homepage. Resztę opisuje [docs/integrations.pl.md](docs/integrations.pl.md). Widgety samego Homepage działają bez zmian i opisuje je [jego dokumentacja](https://gethomepage.dev/widgets/) (po angielsku).

## Monitoring wielu maszyn

Wszystko ustawia się w przeglądarce: **Edytuj > Hosty i dyski > Dodaj host**. SPDpage tylko odczytuje dane i niczego nie instaluje na innych maszynach.

| Źródło         | Do czego                                   | Co wpisać                                                |
| -------------- | ------------------------------------------ | -------------------------------------------------------- |
| **Ta maszyna** | maszyna, na której działa SPDpage          | ścieżki dysków podłączonych do kontenera                 |
| **Beszel**     | maszyny, które pilnuje już hub Beszel      | adres huba, login, hasło i nazwa systemu                 |
| **Glances**    | dowolna maszyna z Glances w trybie serwera | adres z portem 61208 oraz login, jeśli Glances go wymaga |

Dla każdego hosta widać, o ile podaje to źródło:

- użycie i obciążenie procesora, wolną i całkowitą pamięć, temperaturę z własnym progiem ostrzeżenia, czas pracy,
- każdy dysk z miejscem zajętym i całkowitym oraz progiem ostrzeżenia, pod własnymi nagłówkami, np. `[Archiwum]`,
- powód, gdy host nie odpowiada: zły login, zły adres, nieznana nazwa systemu albo zatrzymany agent.

Host może być zawsze widoczny albo czekać pod przyciskiem **Pozostałe hosty**.

### Dyski maszyny z Beszela

Agent Beszela sam zgłasza tylko dysk systemowy, pozostałe trzeba w nim dopisać. Gdy agent działa w Dockerze, podłącz folder z każdego dysku. Nazwa po podwójnym podkreśleniu to nazwa wyświetlana:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Filmy:ro
```

Gdy agent działa jako usługa systemowa, ustaw `EXTRA_FILESYSTEMS=/mnt/disk1__Filmy`. Potem zostaw w SPDpage pole **Dyski** puste, żeby zobaczyć wszystkie, albo wypisz wybrane pod tymi nazwami. Te linie są gotowe do skopiowania w formularzu hosta. Więcej w [dokumentacji Beszela](https://beszel.dev/guide/additional-disks) (po angielsku).

### Dyski maszyny z Glances

Jeśli Glances działa w Dockerze, podłącz do niego system plików maszyny (`-v /:/rootfs:ro`). Jej dyski pojawią się wtedy jako `/rootfs/...`. Pełne polecenie jest w [docs/spdpage.md](docs/spdpage.md#add-a-second-host). Nie wystawiaj portu Glances do internetu.

## Plany

- widżet MikroTik Manager

Wszystko, co SPDpage przejmuje bez zmian, opisuje [dokumentacja Homepage](https://gethomepage.dev/) (po angielsku).

## Uruchomienie ze źródeł

```bash
pnpm install
mkdir -p config
pnpm dev
```

Otwórz http://localhost:3000.

## Własny obraz z gałęzi `latest`

Gałąź `latest` zawiera zawsze najnowszą wydaną wersję, a na `dev` toczą się prace. Żeby zbudować obraz samemu zamiast go pobierać:

```bash
git clone --depth 1 -b latest https://github.com/spdpcbuild-dev/spdpage.git
cd spdpage
docker build -t spdpage:local .
```

Potem wpisz `image: spdpage:local` w pliku `compose.yaml` z części [Instalacja](#instalacja) i wykonaj `docker compose up -d`. Aktualizacja:

```bash
git pull
docker build -t spdpage:local .
```

i jeszcze raz `docker compose up -d` w folderze z plikiem `compose.yaml`.

Nie wystawiaj strony do internetu bez reverse proxy z logowaniem albo VPN-u.

## Wsparcie

SPDpage tworzy po godzinach jedna osoba. Jeśli Ci się przydaje, możesz [postawić mi kawę](https://buymeacoffee.com/spdpc) ☕. Projekt, na którym bazuje, wesprzesz na stronie [Homepage](https://github.com/gethomepage/homepage).

## Licencja

[GPL-3.0](LICENSE), taka sama jak Homepage.
