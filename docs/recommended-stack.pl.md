[English](recommended-stack.md) | [Polski](recommended-stack.pl.md)

# Zalecany zestaw HomeLab i katalog widgetów

Dobierz narzędzia do funkcji SPDpage, które chcesz uruchomić. Żadna z tych aplikacji nie jest obowiązkową zależnością; nie trzeba instalować wszystkich naraz.

## Funkcjonalności i zalecane aplikacje

| Funkcjonalność SPDpage | Zalecana aplikacja | Zastosowanie i konfiguracja |
| --- | --- | --- |
| Panel hostów, wykresy CPU/RAM/temperatury i zajętość dysków | [Beszel](https://beszel.dev/) / [Glances](https://github.com/nicolargo/glances) | Źródło danych zdalnego hosta; alternatywy. Lokalny odczyt nie wymaga dodatkowej aplikacji. [Instrukcja](integrations.pl.md#hosty-z-beszela) |
| Dostępność usług, uptime i incydenty | [Uptime Kuma](https://github.com/louislam/uptime-kuma) | Zalecane do monitoringu dostępności: dane strony statusu i rozszerzone szczegóły. [Instrukcja](added-widgets/uptimekuma.pl.md) |
| Automatyczne wykrywanie usług i skrótów | [Caddy](https://caddyserver.com/) | Zalecane do detekcji poprzez eksport aktywnej konfiguracji tylko do odczytu; opcjonalne przy skrótach IP:port. [Instrukcja](spdpage.pl.md#wykrywanie-z-caddy) |
| Stan kontenerów i stacków | [Portainer](https://github.com/portainer/portainer) | Widget odczytuje widoczne środowiska oraz stan kontenerów i stacków; zarządzanie pozostaje w Portainerze. [Instrukcja](added-widgets/portainer.pl.md) |
| Stan kontenerów, logi i aktualizacje obrazów | [Dozzle](https://dozzle.dev/) | Widget pokazuje stan i informacje o aktualizacjach; logi i aktualizowanie są w samym Dozzle. [Instrukcja](added-widgets/dozzle.pl.md) |
| Kondycja dysków SMART | [Beszel](https://beszel.dev/) / [Scrutiny](https://github.com/AnalogJ/scrutiny) | Wystarczy jedno źródło. Opcjonalny widget Scrutiny liczy dyski sprawne, niesprawne i o nieznanym stanie. SMART wymaga zgodnych dysków i dostępu kolektora. [Instrukcja](integrations.pl.md) |
| Status kopii zapasowych | [HBM](https://github.com/spdpcbuild-dev/hbm) | Liczniki wyników kopii i alarmy; wykonywanie i odtwarzanie pozostaje w aplikacji backupu. [Instrukcja](added-widgets/hbm.pl.md) |
| Powiadomienia o awariach | [ntfy](https://ntfy.sh/) / Discord / Telegram | Wybierz jeden skonfigurowany kanał alertów SPDpage. [Instrukcja](integrations.pl.md) |
| Historia prędkości Internetu | [Speedtest Tracker](https://docs.speedtest-tracker.dev/) | Odczyt wyników, prędkości, pingu i ostatnich pomiarów. [Instrukcja](added-widgets/speedtest.pl.md) |
| Statystyki DNS | [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome) / [Pi-hole](https://pi-hole.net/) | Wybierz widget zgodny z używanym serwerem DNS. [Instrukcja](widgets/services/adguard-home.md) |
| Dostępność urządzeń w sieci | [NetMap](https://github.com/xoriin/NetMap) | Liczba urządzeń, online/offline i czas odpowiedzi. [Instrukcja](added-widgets/netmap.pl.md) |
| Zaawansowane mierniki systemowe | [Netdata](https://www.netdata.cloud/) | Opcjonalne mierniki i wykresy lokalnego Agenta, w tym sieć RX/TX. [Instrukcja](added-widgets/netdata.pl.md) |
| Monitoring UPS i wykresy zasilania | [PeaNUT](https://github.com/Brandawg93/PeaNUT) + [NUT](https://networkupstools.org/) | Opcjonalne; wymaga obsługiwanego UPS i NUT. Pola zależą od sprzętu. [Instrukcja](added-widgets/peanut.pl.md) |

## Katalog widgetów według kategorii

W edytorze skrótu wybierz **Kategoria Widgetu**, a następnie **Widget**. Pole **Wyszukaj widget** przeszukuje wszystkie kategorie po nazwie lub identyfikatorze, niezależnie od poprzedniego filtra. Zmiana filtra nie zmienia zapisanej konfiguracji. Wybór widgetu jest alfabetyczny; wyczyszczenie wyszukiwania przywraca pełną listę. Kategorie dotyczą 177 widgetów usług dostępnych w edytorze, nie osobnych widgetów nagłówka.

| Kategoria | Liczba | Widgety (alfabetycznie) |
| --- | ---: | --- |
| Monitoring | 16 | Beszel, Checkmk, Gatus, Glances, Grafana, Health checks, MySpeed, Netdata, NetMap, Prometheus, Prometheus Metric, Pulse, Speedtest Tracker, Uptime Kuma, UptimeRobot, Zabbix |
| Sieć i DNS | 28 | Adguard Home, Authentik, Caddy, Cloudflare Tunnels, Crowdsec, DeveLanCacheUI, FRITZ!Box, Gluetun, Headscale, Mikrotik, NetAlertX, NetBird, NextDNS, Nginx Proxy Manager, Omada, OpenWRT, OPNSense, Pangolin, pfSense, PiHole, RustDesk, SWAG Dashboard, Syncthing Relay Server, Tailscale, Technitium DNS Server, Traefik, Unifi Controller, Wg-Easy |
| Kontenery i serwery | 10 | Arcane, ArgoCD, Dockhand, Dozzle, Komodo, Portainer, Proxmox, Unraid, Watchtower, What's Up Docker |
| Backup i dyski | 13 | Backrest, Duplicati, HBM (HomeLab Backup Manager), Kopia, OpenMediaVault, Proxmox Backup Server, QNAP, Scrutiny, Syncthing, Synology Disk Station, TrueNas, UniFi Drive, UrBackup |
| Multimedia | 38 | Atsumeru, Audiobookshelf, Bazarr, Booklore, BookOrbit, Calibre-web, Channels DVR Server, Dispatcharr, Emby, Fileflows, HDHomerun, Immich, Jellyfin, Jellystat, Kavita, Komga, Lidarr, Maintainerr, Medusa, Mylar3, Navidrome, Ombi, PhotoPrism, Plex, Radarr, Readarr, Seerr Widget, Sonarr, Sportarr, Stash, Suwayomi, Tautulli (Plex), Tdarr, Tracearr, Tube Archivist, Unmanic, Xteve, Your Spotify |
| Pobieranie | 15 | Autobrr, Deluge, Flood, Jackett, JDownloader, NZBget, Prowlarr, Pyload, qBittorrent, qui, ruTorrent, SABnzbd, Slskd, Synology Download Station, Transmission |
| Gaming | 13 | Battle.net, GameDig, GOG, Minecraft, Nintendo Switch, PlayStation Network, Pterodactyl, RetroAchievements, Riot Games, Romm, Steam, Wargaming.net, Xbox |
| Smart Home | 12 | APC UPS Monitoring, ESPHome, EVCC, Frigate, Home Assistant, Homebridge, Moonraker (Klipper), OctoPrint, OpenDTU, PeaNUT, Plant-it, Spoolman |
| Produktywność | 22 | Azure DevOps, Calendar, Changedetection.io, Feed, Filebrowser, FreshRSS, Gitea, Gitlab, Homebox, Karakeep, Linkwarden, LubeLogger, Mailcow, Mastodon, Mealie, Miniflux, Nextcloud, Paperless-ngx, SparkyFitness, Tandoor, Trilium, Vikunja |
| Finanse | 5 | Coin Market Cap, Firefly III, Ghostfolio, Stocks, Wallos |
| Inne | 5 | Custom API, Gotify, iFrame, MJPEG, ntfy |

Łącznie: **177 widgetów**. Klasyfikacja pochodzi z [katalogu edytora](../src/spdpage/widget-categories.json). Widget może działać również w innej sekcji dashboardu; kategoria jest tylko filtrem wyboru.

[Pełny katalog ze zrzutami](widget-catalogue.pl.md) · [Utrzymanie katalogu i publikacja witryny](widget-catalogue-maintenance.pl.md)
