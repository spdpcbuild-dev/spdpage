[English](README.md) | **Polski**

# Dodane widgety i integracje

W SPDpage są dwa rodzaje widgetów:

- **Wszystkie widgety z Homepage działają bez zmian.** Ich spis i konfiguracja są na stronach Homepage (po angielsku): [widgety](https://gethomepage.dev/widgets/), [usługi](https://gethomepage.dev/widgets/services/), [widgety informacyjne](https://gethomepage.dev/widgets/info/).
- **Te poniżej powstały dla SPDpage.** Część jest nowa, a część to widgety z Homepage w bogatszym wyglądzie. Każdy ma stronę ze zrzutem, spisem wszystkiego, co pokazuje, konfiguracją dla SPDpage i konfiguracją dla oryginalnego Homepage.

Dane na zrzutach są zmyślone.

**Grupy:** [Platformy gier](#platformy-gier) · [Multimedia i zdjęcia](#multimedia-i-zdjęcia) · [Sieć i zdalny dostęp](#sieć-i-zdalny-dostęp) · [Serwery, kontenery i kopie](#serwery-kontenery-i-kopie) · [Hosty i dyski](#hosty-i-dyski) · [Sama strona](#sama-strona)

**A–Z:** [Battle.net](battlenet.pl.md) · [Dozzle](dozzle.pl.md) · [GOG](gog.pl.md) · [HBM](hbm.pl.md) · [Hosty z Beszela](../integrations.pl.md#hosty-z-beszela) · [Hosty z Glances](../integrations.pl.md#hosty-z-glances) · [Immich](immich.pl.md) · [Jellyfin / Emby](jellyfin.pl.md) · [League of Legends](riot.pl.md) · [Lidarr](lidarr.pl.md) · [Netdata](netdata.pl.md) · [NetMap](netmap.pl.md) · [Nextcloud](nextcloud.pl.md) · [Nintendo Switch](nintendo.pl.md) · [PeaNUT](peanut.pl.md) · [PhotoPrism](photoprism.pl.md) · [PlayStation Network](psn.pl.md) · [Plex](plex.pl.md) · [Pogoda po miejscowości](../integrations.pl.md#pogoda-po-miejscowości) · [Portainer](portainer.pl.md) · [Powiadomienia](../integrations.pl.md#powiadomienia) · [qBittorrent](qbittorrent.pl.md) · [Radarr](radarr.pl.md) · [RetroAchievements](retroachievements.pl.md) · [RustDesk](rustdesk.pl.md) · [Seerr](seerr.pl.md) · [Sonarr](sonarr.pl.md) · [Stan dysków (SMART)](../integrations.pl.md#stan-dysków-smart) · [Speedtest Tracker](speedtest.pl.md) · [Steam](steam.pl.md) · [Strony dla domowników](../integrations.pl.md#strony-dla-domowników) · [Uptime Kuma](uptimekuma.pl.md) · [Wargaming](wargaming.pl.md) · [Xbox](xbox.pl.md)

## Platformy gier

| Widget                                       | Rodzaj | Co pokazuje                                                           | Czego wymaga               | Samym YAML-em w oryginalnym Homepage |
| -------------------------------------------- | ------ | --------------------------------------------------------------------- | -------------------------- | ------------------------------------ |
| [Battle.net](battlenet.pl.md)                | nowy   | Diablo III z bohaterem i ekwipunkiem, World of Warcraft, StarCraft II | darmowy Client ID i sekret | nie                                  |
| [GOG](gog.pl.md)                             | nowy   | gry, godziny, osiągnięcia, ostatnie gry                               | publiczny profil           | częściowo                            |
| [League of Legends](riot.pl.md)              | nowy   | ranga, wygrane, ostatnie mecze                                        | darmowy klucz API          | częściowo                            |
| [Nintendo Switch](nintendo.pl.md)            | nowy   | w co się gra i jak długo                                              | adres z nxapi              | częściowo                            |
| [PlayStation Network](psn.pl.md)             | nowy   | kto w co gra, trofea, PlayStation Plus, ostatnie gry                  | klucz z przeglądarki       | nie                                  |
| [RetroAchievements](retroachievements.pl.md) | nowy   | punkty, miejsce, gry na 100% i ukończone                              | darmowy klucz API          | częściowo                            |
| [Steam](steam.pl.md)                         | nowy   | kto w co gra, poziom, gry i czas gry                                  | darmowy klucz API          | częściowo                            |
| [Wargaming](wargaming.pl.md)                 | nowy   | bitwy, wygrane i pojazdy w World of Tanks, Warships i Blitz           | darmowe ID aplikacji       | częściowo                            |
| [Xbox](xbox.pl.md)                           | nowy   | kto w co gra, gamerscore, osiągnięcia, ostatnie gry                   | darmowy klucz OpenXBL      | częściowo                            |

## Multimedia i zdjęcia

| Widget                            | Rodzaj             | Co pokazuje                                                 | Czego wymaga           | Samym YAML-em w oryginalnym Homepage |
| --------------------------------- | ------------------ | ----------------------------------------------------------- | ---------------------- | ------------------------------------ |
| [Immich](immich.pl.md)            | rozszerzony wygląd | zdjęcia z tego dnia z poprzednich lat                       | klucz API              | częściowo                            |
| [Jellyfin / Emby](jellyfin.pl.md) | rozszerzony wygląd | co jest odtwarzane, z plakatami i postępem, ostatnio dodane | klucz API              | częściowo                            |
| [Nextcloud](nextcloud.pl.md)      | rozszerzony wygląd | ostatnie zmiany w plikach i najbliższe wydarzenia           | konto, hasło aplikacji | częściowo                            |
| [PhotoPrism](photoprism.pl.md)    | rozszerzony wygląd | zdjęcia z tego dnia z poprzednich lat                       | konto                  | częściowo                            |
| [Plex](plex.pl.md)                | rozszerzony wygląd | co jest odtwarzane, z plakatami i postępem, ostatnio dodane | token                  | częściowo                            |
| [qBittorrent](qbittorrent.pl.md)  | rozszerzony wygląd | pobierania z postępem, oczekujące i ukończone               | login                  | częściowo                            |
| [Sonarr](sonarr.pl.md)            | rozszerzony wygląd | pobierania i najbliższe odcinki, z plakatami                | klucz API              | częściowo                            |
| [Radarr](radarr.pl.md)            | rozszerzony wygląd | pobierania i nadchodzące filmy, z plakatami                 | klucz API              | częściowo                            |
| [Lidarr](lidarr.pl.md)            | rozszerzony wygląd | pobierania i nadchodzące albumy, z okładkami                | klucz API              | częściowo                            |
| [Seerr](seerr.pl.md)              | rozszerzony wygląd | prośby czekające na zgodę i ostatnie                        | klucz API              | częściowo                            |

## Sieć i zdalny dostęp

| Widget                     | Rodzaj | Co pokazuje                                          | Czego wymaga | Samym YAML-em w oryginalnym Homepage |
| -------------------------- | ------ | ---------------------------------------------------- | ------------ | ------------------------------------ |
| [NetMap](netmap.pl.md)     | nowy   | urządzenia w sieci, aktywne i nieaktywne, opóźnienie | klucz API    | tak                                  |
| [RustDesk](rustdesk.pl.md) | nowy   | które komputery są online, z linkiem do połączenia   | niczego      | link i ping                          |
| [Speedtest Tracker](speedtest.pl.md) | rozszerzony wygląd | ostatnie 1–10 wyników pomiaru, serwer, szybkości, ping, utrata pakietów | token API `results:read` | częściowo |
| [Uptime Kuma](uptimekuma.pl.md) | rozszerzony wygląd | publiczne monitory, dostępność, historia, incydenty i prace serwisowe | strona statusu | częściowo |

## Serwery, kontenery i kopie

| Widget                       | Rodzaj             | Co pokazuje                                                           | Czego wymaga                     | Samym YAML-em w oryginalnym Homepage |
| ---------------------------- | ------------------ | --------------------------------------------------------------------- | -------------------------------- | ------------------------------------ |
| [Dozzle](dozzle.pl.md)       | nowy               | kontenery działające, niesprawne, z aktualizacją i najbardziej zajęte | login, jeśli Dozzle o niego pyta | nie                                  |
| [HBM](hbm.pl.md)             | nowy               | kopie udane, z ostrzeżeniem i nieudane, alarmy                        | klucz API                        | tak                                  |
| [PeaNUT](peanut.pl.md) | rozszerzony wygląd | parametry UPS i osobno włączane wykresy na żywo | NUT przez PeaNUT | częściowo |
| [Portainer](portainer.pl.md) | rozszerzony wygląd | wszystkie środowiska, kontenery wymagające uwagi, stacki              | token dostępu                    | częściowo                            |
| [Szczegóły kopii (Backrest, Duplicati, Kopia, UrBackup, PBS)](backup-details.pl.md) | rozszerzony wygląd | konfigurowalne zadania, magazyny, ostatnie operacje, stan i rozmiary | istniejące dane logowania widżetu | nie |

## Hosty i dyski

| Integracja                                                     | Co daje                                                |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| [Hosty z Beszela](../integrations.pl.md#hosty-z-beszela)       | procesor, pamięć, temperatura, czas pracy i każdy dysk |
| [Hosty z Glances](../integrations.pl.md#hosty-z-glances)       | to samo dla maszyn z Glances                           |
| [Stan dysków (SMART)](../integrations.pl.md#stan-dysków-smart) | stan każdego dysku i objawy zbliżającej się awarii     |

## Sama strona

| Integracja                                                             | Co daje                                                        |
| ---------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Pogoda po miejscowości](../integrations.pl.md#pogoda-po-miejscowości) | bez współrzędnych i bez klucza                                 |
| [Powiadomienia](../integrations.pl.md#powiadomienia)                   | ntfy, Discord lub Telegram, o hostach, temperaturach i dyskach |
| [Strony dla domowników](../integrations.pl.md#strony-dla-domowników)   | prosta strona pod własnym adresem, z dużymi kaflami do wyboru  |

**Rozszerzony wygląd** to widget z Homepage, który pokazuje więcej. Włącza go jedna linia, `extended: true`, albo **Rozszerzony** w formularzu skrótu. Oryginalny Homepage pomija tę linię, więc te same pliki działają w obu.

Obrazki przechodzą przez serwer, więc klucze nigdy nie trafiają do przeglądarki. Tytuły i zdjęcia widzi każdy, kto może otworzyć stronę.

## Galeria

### Platformy gier

| [![Battle.net](images/battlenet.pl.webp)](battlenet.pl.md) | [![GOG](images/gog.pl.webp)](gog.pl.md)                                           |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [![League of Legends](images/riot.pl.webp)](riot.pl.md)    | [![Nintendo Switch](images/nintendo.pl.webp)](nintendo.pl.md)                     |
| [![PlayStation Network](images/psn.pl.webp)](psn.pl.md)    | [![RetroAchievements](images/retroachievements.pl.webp)](retroachievements.pl.md) |
| [![Steam](images/steam.pl.webp)](steam.pl.md)              | [![Wargaming](images/wargaming.pl.webp)](wargaming.pl.md)                         |
| [![Xbox](images/xbox.pl.webp)](xbox.pl.md)                 |                                                                                   |

### Multimedia i zdjęcia

| [![Immich](images/immich.pl.webp)](immich.pl.md)          | [![Jellyfin / Emby](images/jellyfin.pl.webp)](jellyfin.pl.md)   |
| --------------------------------------------------------- | --------------------------------------------------------------- |
| [![Nextcloud](images/nextcloud.pl.webp)](nextcloud.pl.md) | [![PhotoPrism](images/photoprism.pl.webp)](photoprism.pl.md)    |
| [![Plex](images/plex.pl.webp)](plex.pl.md)                | [![qBittorrent](images/qbittorrent.pl.webp)](qbittorrent.pl.md) |
| [![Sonarr](images/sonarr.pl.webp)](sonarr.pl.md)          | [![Radarr](images/radarr.pl.webp)](radarr.pl.md)                |
| [![Lidarr](images/lidarr.pl.webp)](lidarr.pl.md)          | [![Seerr](images/seerr.pl.webp)](seerr.pl.md)                   |

### Sieć i zdalny dostęp

| [![NetMap](images/netmap.pl.webp)](netmap.pl.md) | [![RustDesk](images/rustdesk.pl.webp)](rustdesk.pl.md) |
| ------------------------------------------------ | ------------------------------------------------------ |

### Serwery, kontenery i kopie

| [![Dozzle](images/dozzle.pl.webp)](dozzle.pl.md)          | [![HBM](images/hbm.pl.webp)](hbm.pl.md) |
| --------------------------------------------------------- | --------------------------------------- |
| [![Portainer](images/portainer.pl.webp)](portainer.pl.md) |                                         |

## Jak dodać widget

Te same kroki dla każdego widgetu poniżej:

1. Naciśnij **ołówek** na dole strony. Przy pierwszej zmianie na danym urządzeniu strona pyta o hasło edycji.
2. Otwórz sekcję i wybierz skrót albo naciśnij **Dodaj skrót**.
3. Wpisz nazwę i adres. **Dobierz ikonę** znajdzie ikonę sama.
4. W polu **Widget** wybierz ten, którego potrzebujesz. Pod spodem pojawią się jego pola, podpowiedź, skąd wziąć klucz, i link do tej strony.
5. W **Pokazywane dane** włącz liczby, które chcesz widzieć. Kafel pokazuje wszystkie włączone, bez limitu; na początku włączone są zwykłe dla danego widgetu.
6. Naciśnij **Zapisz**.

**Gdy nie działa:** adres musi być osiągalny z kontenera SPDpage, więc wpisz adres serwera w sieci, a nie `localhost`. Klucze zostają na serwerze; zapisany klucz widać tylko jako **Zapisane** i można go zmienić, ale nie odczytać. **Cofnij ostatnią zmianę** pod ołówkiem cofa każdą zmianę kafli.

W plikach widget stoi w `services.yaml`, tak jak w Homepage; na każdej stronie jest przykład.

## W oryginalnym Homepage, bez SPDpage

Sam wpis w rodzaju `type: steam` tam nie zadziała, bo kod widgetu jest częścią SPDpage. Są trzy sposoby:

### Sama konfiguracja

Homepage ma uniwersalny widget [`customapi`](https://gethomepage.dev/widgets/services/customapi/), który odczytuje liczby i krótkie listy spod podanego adresu. Tam, gdzie to wystarcza, na stronie widgetu jest konfiguracja gotowa do wklejenia do `services.yaml`. Jest prostsza: bez obrazków, znajomych i podpowiedzi, gdy klucz nie działa. Każda otwarta przeglądarka pyta osobno, więc przy usługach z limitem zapytań zostaw długi `refreshInterval`.

### Ten sam wygląd w oryginalnym Homepage albo w forku

Kod widgetów można dodać do źródeł innego Homepage. Robi to skrypt; potrzebne są Git, Node.js i Docker:

```bash
git clone --depth 1 https://github.com/spdpcbuild-dev/spdpage.git
git clone --depth 1 --branch v2.11.0 https://github.com/gethomepage/homepage.git
cd spdpage
node scripts/add-to-homepage.mjs ../homepage                       # wszystkie
node scripts/add-to-homepage.mjs ../homepage steam dozzle extended # albo tylko wybrane
cd ../homepage
docker build -t homepage:widgets .
```

`extended` to rozszerzony wygląd Plex, Jellyfin, Emby, qBittorrent, Immich, PhotoPrism, Nextcloud, Portainer, Sonarr, Radarr, Lidarr i Seerr. Potem wpisz `image: homepage:widgets` w swoim pliku compose; konfiguracja zostaje tam, gdzie była. Skrypt został sprawdzony ze źródłami Homepage 2.11.0. W forku, który zmienił te same miejsca, zatrzyma się i poda nazwę pliku.

Nie ma tam formularzy, więc konfigurację wpisuje się ręcznie, jak w przykładach. Kod jest na licencji [GPL-3.0](../../LICENSE), tak jak Homepage: fork, który publikujesz, musi na niej zostać i podawać, skąd pochodzi kod.

Trzeci sposób to zmiana jednej linii, `image`, na [SPDpage](../../README.pl.md): czyta te same pliki.

---

Przydało się? Możesz [postawić mi kawę](https://buymeacoffee.com/spdpc) ☕. Coś nie działa? [Napisz tutaj](https://github.com/spdpcbuild-dev/spdpage/issues).

[Urządzenia magazynujące (DiskStation, QNAP, TrueNAS, OpenMediaVault, UniFi Drive)](storage-details.pl.md) — rozszerzone dane i wykresy obserwowanych odczytów.

- [Rozszerzone widgety DNS, reverse proxy i sieci mesh](network-extra.pl.md)

- [Rozszerzone widgety książek, statystyk i biblioteki ROM](reading-details.pl.md)

- [Rozszerzone widgety monitorowania operacyjnego](ops-monitoring.pl.md)

[Dom i wiedza (Homebox, Mealie, Paperless-ngx, PlantIt, Changedetection.io, FreshRSS, Miniflux)](knowledge-details.pl.md) — dane zbiorcze i wykresy obserwowanych odczytów.

[Prywatne widżety domowe, subskrypcyjne i zdrowotne](household-private-details.pl.md) — wykresy po świadomym włączeniu oraz świadome odłożenie funkcji prywatnych.
