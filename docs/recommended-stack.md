[English](recommended-stack.md) | [Polski](recommended-stack.pl.md)

# Recommended HomeLab stack and widget catalogue

Choose companion applications for the SPDpage features you want. None is a mandatory dependency and there is no need to install every application at once.

## Features and recommended applications

| SPDpage feature | Recommended application | Usage and setup |
| --- | --- | --- |
| Host panel, CPU/RAM/temperature charts and mounted disk usage | [Beszel](https://beszel.dev/) / [Glances](https://github.com/nicolargo/glances) | Remote data source; both are alternatives. Local readings need no companion app. [Setup](integrations.md#beszel-hosts) |
| Service availability, uptime and incidents | [Uptime Kuma](https://github.com/louislam/uptime-kuma) | Recommended for service availability: status page metrics and extended monitoring details. [Setup](added-widgets/uptimekuma.md) |
| Automatic discovery of services and shortcuts | [Caddy](https://caddyserver.com/) | Recommended for discovery through a read-only active configuration export; optional if using IP:port shortcuts. [Setup](spdpage.md#caddy-discovery) |
| Container and stack status | [Portainer](https://github.com/portainer/portainer) | Widget reads the visible environments and container/stack status; management remains in Portainer. [Setup](added-widgets/portainer.md) |
| Container health, logs and image updates | [Dozzle](https://dozzle.dev/) | Widget displays status and update indicators; logs and updating are in Dozzle itself. [Setup](added-widgets/dozzle.md) |
| SMART drive health | [Beszel](https://beszel.dev/) / [Scrutiny](https://github.com/AnalogJ/scrutiny) | One source is sufficient. Optional Scrutiny widget counts passed, failed and unknown drives. SMART requires compatible drives and collector access. [Setup](integrations.md) |
| Backup status | [HBM](https://github.com/spdpcbuild-dev/hbm) | Shows backup outcome counts and alarms; creation and restoration stay in the backup application. [Setup](added-widgets/hbm.md) |
| Failure notifications | [ntfy](https://ntfy.sh/) / Discord / Telegram | Choose one configured destination for SPDpage alerts. [Setup](integrations.md#notifications) |
| Internet speed history | [Speedtest Tracker](https://docs.speedtest-tracker.dev/) | Read-only results, speeds, ping and recent measurements. [Setup](added-widgets/speedtest.md) |
| DNS statistics | [AdGuard Home](https://github.com/AdguardTeam/AdGuardHome) / [Pi-hole](https://pi-hole.net/) | Use the widget matching your DNS resolver. [Setup](widgets/services/adguard-home.md) |
| Device availability on the network | [NetMap](https://github.com/xoriin/NetMap) | Device counts, online/offline and response times. [Setup](added-widgets/netmap.md) |
| Advanced system metrics | [Netdata](https://www.netdata.cloud/) | Optional local Agent metrics and charts, including network RX/TX. [Setup](added-widgets/netdata.md) |
| UPS monitoring and power charts | [PeaNUT](https://github.com/Brandawg93/PeaNUT) + [NUT](https://networkupstools.org/) | Optional; requires a supported UPS and NUT. Actual fields depend on hardware. [Setup](added-widgets/peanut.md) |

## Widget catalogue by category

In the shortcut editor, select **Widget category** and then **Widget**. **Search for widget** searches all categories by name or identifier, regardless of the previous filter. Filtering does not change the stored configuration. Widgets are sorted alphabetically; clearing the search restores the full list. The categories cover the 177 service widgets available in the editor, not separate header widgets.

| Category | Count | Widgets (alphabetical) |
| --- | ---: | --- |
| Monitoring | 16 | Beszel, Checkmk, Gatus, Glances, Grafana, Health checks, MySpeed, Netdata, NetMap, Prometheus, Prometheus Metric, Pulse, Speedtest Tracker, Uptime Kuma, UptimeRobot, Zabbix |
| Network and DNS | 28 | Adguard Home, Authentik, Caddy, Cloudflare Tunnels, Crowdsec, DeveLanCacheUI, FRITZ!Box, Gluetun, Headscale, Mikrotik, NetAlertX, NetBird, NextDNS, Nginx Proxy Manager, Omada, OpenWRT, OPNSense, Pangolin, pfSense, PiHole, RustDesk, SWAG Dashboard, Syncthing Relay Server, Tailscale, Technitium DNS Server, Traefik, Unifi Controller, Wg-Easy |
| Containers and servers | 10 | Arcane, ArgoCD, Dockhand, Dozzle, Komodo, Portainer, Proxmox, Unraid, Watchtower, What's Up Docker |
| Backup and disks | 13 | Backrest, Duplicati, HBM (HomeLab Backup Manager), Kopia, OpenMediaVault, Proxmox Backup Server, QNAP, Scrutiny, Syncthing, Synology Disk Station, TrueNas, UniFi Drive, UrBackup |
| Media | 38 | Atsumeru, Audiobookshelf, Bazarr, Booklore, BookOrbit, Calibre-web, Channels DVR Server, Dispatcharr, Emby, Fileflows, HDHomerun, Immich, Jellyfin, Jellystat, Kavita, Komga, Lidarr, Maintainerr, Medusa, Mylar3, Navidrome, Ombi, PhotoPrism, Plex, Radarr, Readarr, Seerr Widget, Sonarr, Sportarr, Stash, Suwayomi, Tautulli (Plex), Tdarr, Tracearr, Tube Archivist, Unmanic, Xteve, Your Spotify |
| Downloads | 15 | Autobrr, Deluge, Flood, Jackett, JDownloader, NZBget, Prowlarr, Pyload, qBittorrent, qui, ruTorrent, SABnzbd, Slskd, Synology Download Station, Transmission |
| Gaming | 13 | Battle.net, GameDig, GOG, Minecraft, Nintendo Switch, PlayStation Network, Pterodactyl, RetroAchievements, Riot Games, Romm, Steam, Wargaming.net, Xbox |
| Smart home | 12 | APC UPS Monitoring, ESPHome, EVCC, Frigate, Home Assistant, Homebridge, Moonraker (Klipper), OctoPrint, OpenDTU, PeaNUT, Plant-it, Spoolman |
| Productivity | 22 | Azure DevOps, Calendar, Changedetection.io, Feed, Filebrowser, FreshRSS, Gitea, Gitlab, Homebox, Karakeep, Linkwarden, LubeLogger, Mailcow, Mastodon, Mealie, Miniflux, Nextcloud, Paperless-ngx, SparkyFitness, Tandoor, Trilium, Vikunja |
| Finance | 5 | Coin Market Cap, Firefly III, Ghostfolio, Stocks, Wallos |
| Other | 5 | Custom API, Gotify, iFrame, MJPEG, ntfy |

Total: **177 widgets**. Classification comes from the [editor catalogue](../src/spdpage/widget-categories.json). Widgets can still be placed in any dashboard section; categories only filter the picker.

[Full visual catalogue](widget-catalogue.md) · [Catalogue maintenance and site publishing](widget-catalogue-maintenance.md)
