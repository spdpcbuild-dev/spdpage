**English** | [Polski](README.pl.md)

# Added widgets and integrations

SPDpage has two kinds of widgets:

- **All widgets of Homepage work without changes.** Their list and configuration are on the pages of Homepage: [widgets](https://gethomepage.dev/widgets/), [services](https://gethomepage.dev/widgets/services/), [information widgets](https://gethomepage.dev/widgets/info/).
- **Those below were made for SPDpage.** Some are new, others are widgets of Homepage with a richer look. Each has a page with a picture, everything it can show, the configuration for SPDpage and the one for the original Homepage.

The data in the pictures is made up.

**Groups:** [Game platforms](#game-platforms) · [Media and photos](#media-and-photos) · [Network and remote access](#network-and-remote-access) · [Servers, containers and backups](#servers-containers-and-backups) · [Hosts and disks](#hosts-and-disks) · [The page itself](#the-page-itself)

**A–Z:** [Battle.net](battlenet.md) · [Beszel hosts](../integrations.md#beszel-hosts) · [Dozzle](dozzle.md) · [Drive health (SMART)](../integrations.md#drive-health-smart) · [Glances hosts](../integrations.md#glances-hosts) · [GOG](gog.md) · [HBM](hbm.md) · [Immich](immich.md) · [Jellyfin / Emby](jellyfin.md) · [League of Legends](riot.md) · [Lidarr](lidarr.md) · [Netdata](netdata.md) · [NetMap](netmap.md) · [Nextcloud](nextcloud.md) · [Nintendo Switch](nintendo.md) · [Notifications](../integrations.md#notifications) · [Pages for the family](../integrations.md#pages-for-the-family) · [PeaNUT](peanut.md) · [PhotoPrism](photoprism.md) · [PlayStation Network](psn.md) · [Plex](plex.md) · [Portainer](portainer.md) · [qBittorrent](qbittorrent.md) · [Radarr](radarr.md) · [RetroAchievements](retroachievements.md) · [RustDesk](rustdesk.md) · [Seerr](seerr.md) · [Sonarr](sonarr.md) · [Speedtest Tracker](speedtest.md) · [Steam](steam.md) · [Uptime Kuma](uptimekuma.md) · [Wargaming](wargaming.md) · [Weather by town](../integrations.md#weather-by-town) · [Xbox](xbox.md)

## Game platforms

| Widget                                    | Kind | What it shows                                                           | Needs                     | With YAML alone in the original Homepage |
| ----------------------------------------- | ---- | ----------------------------------------------------------------------- | ------------------------- | ---------------------------------------- |
| [Battle.net](battlenet.md)                | new  | Diablo III with the hero and equipment, World of Warcraft, StarCraft II | free client ID and secret | no                                       |
| [GOG](gog.md)                             | new  | games, hours, achievements, recent games                                | a public profile          | partly                                   |
| [League of Legends](riot.md)              | new  | rank, victories, last matches                                           | free API key              | partly                                   |
| [Nintendo Switch](nintendo.md)            | new  | what is played now and for how long                                     | address from nxapi        | partly                                   |
| [PlayStation Network](psn.md)             | new  | who plays what, trophies, PlayStation Plus, recent games                | key from the browser      | no                                       |
| [RetroAchievements](retroachievements.md) | new  | points, place, games mastered and beaten                                | free API key              | partly                                   |
| [Steam](steam.md)                         | new  | who plays what, level, games and time played                            | free API key              | partly                                   |
| [Wargaming](wargaming.md)                 | new  | battles, victories and vehicles in World of Tanks, Warships and Blitz   | free application ID       | partly                                   |
| [Xbox](xbox.md)                           | new  | who plays what, gamerscore, achievements, recent games                  | free OpenXBL key          | partly                                   |

## Media and photos

| Widget                         | Kind          | What it shows                                                  | Needs                 | With YAML alone in the original Homepage |
| ------------------------------ | ------------- | -------------------------------------------------------------- | --------------------- | ---------------------------------------- |
| [Immich](immich.md)            | extended look | photos of this day from earlier years                          | API key               | partly                                   |
| [Jellyfin / Emby](jellyfin.md) | extended look | what is playing with posters and progress, titles added lately | API key               | partly                                   |
| [Nextcloud](nextcloud.md)      | extended look | latest changes in files and what is coming in the calendar     | account, app password | partly                                   |
| [PhotoPrism](photoprism.md)    | extended look | photos of this day from earlier years                          | account               | partly                                   |
| [Plex](plex.md)                | extended look | what is playing with posters and progress, titles added lately | token                 | partly                                   |
| [qBittorrent](qbittorrent.md)  | extended look | downloads with progress, waiting and finished ones             | login                 | partly                                   |
| [Sonarr](sonarr.md)            | extended look | downloads and episodes of the next days, with posters          | API key               | partly                                   |
| [Radarr](radarr.md)            | extended look | downloads and coming films, with posters                       | API key               | partly                                   |
| [Lidarr](lidarr.md)            | extended look | downloads and coming albums, with covers                       | API key               | partly                                   |
| [Seerr](seerr.md)              | extended look | requests waiting for approval and the latest ones              | API key               | partly                                   |

## Network and remote access

| Widget                  | Kind | What it shows                                             | Needs   | With YAML alone in the original Homepage |
| ----------------------- | ---- | --------------------------------------------------------- | ------- | ---------------------------------------- |
| [NetMap](netmap.md)     | new  | devices in the network, online and offline, response time | API key | yes                                      |
| [RustDesk](rustdesk.md) | new  | which computers are online, with a link to connect        | nothing | a link and a ping                        |
| [Speedtest Tracker](speedtest.md) | extended look | latest 1–10 results, server, speeds, ping, packet loss | `results:read` API token | partly |
| [Uptime Kuma](uptimekuma.md) | extended look | public monitors, uptime, history, incidents and maintenance | status page | partly |

## Servers, containers and backups

| Widget                    | Kind          | What it shows                                                     | Needs                           | With YAML alone in the original Homepage |
| ------------------------- | ------------- | ----------------------------------------------------------------- | ------------------------------- | ---------------------------------------- |
| [Dozzle](dozzle.md)       | new           | containers that run, fail or have an update, and the busiest ones | a login, if Dozzle asks for one | no                                       |
| [HBM](hbm.md)             | new           | backups: successful, with warnings and failed; alarms             | API key                         | yes                                      |
| [PeaNUT](peanut.md) | extended look | UPS measurements and independently selectable live charts | NUT via PeaNUT | partly |
| [Portainer](portainer.md) | extended look | every environment, containers that need a look, stacks            | access token                    | partly                                   |
| [Backup details (Backrest, Duplicati, Kopia, UrBackup, PBS)](backup-details.md) | extended look | configurable jobs, stores, recent operations, status and sizes | existing widget credentials | no |

## Hosts and disks

| Integration                                                   | What it gives                                         |
| ------------------------------------------------------------- | ----------------------------------------------------- |
| [Beszel hosts](../integrations.md#beszel-hosts)               | processor, memory, temperature, uptime and every disk |
| [Drive health (SMART)](../integrations.md#drive-health-smart) | the state of each drive and signs of a coming failure |
| [Glances hosts](../integrations.md#glances-hosts)             | the same for machines with Glances                    |

## The page itself

| Integration                                                     | What it gives                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------------- |
| [Notifications](../integrations.md#notifications)               | ntfy, Discord or Telegram, about hosts, temperatures and disks |
| [Pages for the family](../integrations.md#pages-for-the-family) | a simple page at its own address, with large tiles you choose  |
| [Weather by town](../integrations.md#weather-by-town)           | no coordinates and no key                                      |

**Extended look** is a widget of Homepage with more in it. It is one line, `extended: true`, or **Extended** in the form of the shortcut. The original Homepage ignores that line, so the same files work in both.

Pictures come through the server, so the keys never reach the browser. Titles and photos are seen by everybody who can open the page.

## Gallery

### Game platforms

| [![Battle.net](images/battlenet.webp)](battlenet.md) | [![GOG](images/gog.webp)](gog.md)                                           |
| ---------------------------------------------------- | --------------------------------------------------------------------------- |
| [![League of Legends](images/riot.webp)](riot.md)    | [![Nintendo Switch](images/nintendo.webp)](nintendo.md)                     |
| [![PlayStation Network](images/psn.webp)](psn.md)    | [![RetroAchievements](images/retroachievements.webp)](retroachievements.md) |
| [![Steam](images/steam.webp)](steam.md)              | [![Wargaming](images/wargaming.webp)](wargaming.md)                         |
| [![Xbox](images/xbox.webp)](xbox.md)                 |                                                                             |

### Media and photos

| [![Immich](images/immich.webp)](immich.md)          | [![Jellyfin / Emby](images/jellyfin.webp)](jellyfin.md)   |
| --------------------------------------------------- | --------------------------------------------------------- |
| [![Nextcloud](images/nextcloud.webp)](nextcloud.md) | [![PhotoPrism](images/photoprism.webp)](photoprism.md)    |
| [![Plex](images/plex.webp)](plex.md)                | [![qBittorrent](images/qbittorrent.webp)](qbittorrent.md) |
| [![Sonarr](images/sonarr.webp)](sonarr.md)          | [![Radarr](images/radarr.webp)](radarr.md)                |
| [![Lidarr](images/lidarr.webp)](lidarr.md)          | [![Seerr](images/seerr.webp)](seerr.md)                   |

### Network and remote access

| [![NetMap](images/netmap.webp)](netmap.md) | [![RustDesk](images/rustdesk.webp)](rustdesk.md) |
| ------------------------------------------ | ------------------------------------------------ |

### Servers, containers and backups

| [![Dozzle](images/dozzle.webp)](dozzle.md)          | [![HBM](images/hbm.webp)](hbm.md) |
| --------------------------------------------------- | --------------------------------- |
| [![Portainer](images/portainer.webp)](portainer.md) |                                   |

## How to add a widget

The same steps for every widget below:

1. Press the **pencil** at the bottom of the page. The first change on a device asks for the editing password.
2. Open a section and choose a shortcut, or press **Add shortcut**.
3. Enter the name and the address. **Find an icon** picks the icon by itself.
4. In **Widget** choose the one you need. Its fields appear below, with a hint where to get the key and a link to that page.
5. Under **Values to show** switch on the numbers you want to see. The tile shows all of them, without a limit; at first the usual ones of the widget are on.
6. Press **Save**.

**When it does not work:** the address has to be reachable from the container of SPDpage, so use the address of the server in the network, not `localhost`. Keys stay on the server; a saved key is shown only as **Saved** and can be replaced, not read. **Undo last change** in the pencil takes back every change of tiles.

In the files a widget stands in `services.yaml`, as in Homepage; every page has an example.

## In the original Homepage, without SPDpage

A line such as `type: steam` alone does not work there, because the code of the widget is a part of SPDpage. There are three ways:

### Configuration alone

Homepage has a universal widget, [`customapi`](https://gethomepage.dev/widgets/services/customapi/), which reads numbers and short lists from an address. Where it is enough, the page of the widget has a configuration ready to paste into `services.yaml`. It is simpler: no pictures, no friends, no hints when a key is refused. Each open browser asks by itself, so keep `refreshInterval` long for services that count questions.

### The same look in the original Homepage or in a fork

The code of the widgets can be added to the source of another Homepage. A script does it; Git, Node.js and Docker are needed:

```bash
git clone --depth 1 https://github.com/spdpcbuild-dev/spdpage.git
git clone --depth 1 --branch v2.11.0 https://github.com/gethomepage/homepage.git
cd spdpage
node scripts/add-to-homepage.mjs ../homepage                       # all of them
node scripts/add-to-homepage.mjs ../homepage steam dozzle extended # or only some
cd ../homepage
docker build -t homepage:widgets .
```

`extended` stands for the extended look of Plex, Jellyfin, Emby, qBittorrent, Immich, PhotoPrism, Nextcloud, Portainer, Sonarr, Radarr, Lidarr and Seerr. Then put `image: homepage:widgets` into your compose file; the configuration stays where it was. The script was checked with the source of Homepage 2.11.0. In a fork that changed the same places it stops and names the file.

There is no form there, so the configuration is written by hand, as in the examples. The code is under [GPL-3.0](../../LICENSE), like Homepage: a fork that you publish has to stay under it and say where the code comes from.

The third way is to change one line, `image`, to [SPDpage](../../README.md): it reads the same files.

---

Useful? You can [buy me a coffee](https://buymeacoffee.com/spdpc) ☕. Something does not work? [Write here](https://github.com/spdpcbuild-dev/spdpage/issues).

[Storage appliances (DiskStation, QNAP, TrueNAS, OpenMediaVault, UniFi Drive)](storage-details.md) — extended details and observed charts.

- [Extended DNS, proxy and mesh-network widgets](network-extra.md)

- [Extended reading, statistics and ROM library widgets](reading-details.md)

- [Extended operations monitoring widgets](ops-monitoring.md)

[Household and knowledge (Homebox, Mealie, Paperless-ngx, PlantIt, Changedetection.io, FreshRSS, Miniflux)](knowledge-details.md) — aggregate details and observed charts.

[Private household, subscription and health widgets](household-private-details.md) — opt-in observed charts and intentional privacy deferrals.
