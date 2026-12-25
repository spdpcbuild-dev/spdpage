**English** | [Polski](README.pl.md)

# Widgets added by SPDpage

SPDpage has two kinds of widgets:

- **All widgets of Homepage work without changes.** Their list and configuration are on the pages of Homepage: [widgets](https://gethomepage.dev/widgets/), [services](https://gethomepage.dev/widgets/services/), [information widgets](https://gethomepage.dev/widgets/info/).
- **Those below were made for SPDpage.** Some are new, others are widgets of Homepage with a richer look. Each has a page with a picture, everything it can show, the configuration for SPDpage and the one for the original Homepage.

The data in the pictures is made up.

## New widgets

| Widget                                    | What it shows                                                           | Needs                           | With YAML alone in the original Homepage |
| ----------------------------------------- | ----------------------------------------------------------------------- | ------------------------------- | ---------------------------------------- |
| [HBM](hbm.md)                             | backups: successful, with warnings, failed; alarms                      | API key                         | yes                                      |
| [NetMap](netmap.md)                       | devices in the network, online and offline, response time               | API key                         | yes                                      |
| [PlayStation Network](psn.md)             | who plays what, trophies, PlayStation Plus, recent games                | key from the browser            | no                                       |
| [Steam](steam.md)                         | who plays what, level, games and time played                            | free API key                    | partly                                   |
| [Wargaming](wargaming.md)                 | World of Tanks, Warships and Blitz: battles, victories, vehicles        | free application ID             | partly                                   |
| [Battle.net](battlenet.md)                | Diablo III with the hero and equipment, World of Warcraft, StarCraft II | free client ID and secret       | no                                       |
| [Xbox](xbox.md)                           | who plays what, gamerscore, achievements, recent games                  | free OpenXBL key                | partly                                   |
| [RetroAchievements](retroachievements.md) | points, place, games mastered and beaten                                | free API key                    | partly                                   |
| [Riot Games](riot.md)                     | League of Legends: rank, victories, last matches                        | free API key                    | partly                                   |
| [Nintendo Switch](nintendo.md)            | what is played now and for how long                                     | address from nxapi              | partly                                   |
| [GOG](gog.md)                             | games, hours, achievements, recent games                                | a public profile                | partly                                   |
| [Dozzle](dozzle.md)                       | containers: running, failing, with updates, the busiest                 | a login, if Dozzle asks for one | no                                       |
| [RustDesk](rustdesk.md)                   | which computers are online, with a link to connect                      | nothing                         | a link and a ping                        |

## Widgets of Homepage with an extended look

One line, `extended: true`, or **Look of the tile** in the form of the shortcut. The original Homepage ignores that line, so the same files work in both.

| Widget                         | What it shows                                                  | Needs        | With YAML alone in the original Homepage |
| ------------------------------ | -------------------------------------------------------------- | ------------ | ---------------------------------------- |
| [Plex](plex.md)                | what is playing with posters and progress, titles added lately | token        | partly                                   |
| [Jellyfin / Emby](jellyfin.md) | the same for Jellyfin and Emby                                 | API key      | partly                                   |
| [qBittorrent](qbittorrent.md)  | downloads with progress, waiting and finished ones             | login        | partly                                   |
| [Immich](immich.md)            | photos of this day from earlier years                          | API key      | partly                                   |
| [Portainer](portainer.md)      | every environment, containers that need a look, stacks         | access token | partly                                   |

Pictures come through the server, so the keys never reach the browser. Titles and photos are seen by everybody who can open the page.

Hosts and disks, drive health, weather by town, notifications and pages for the family are not widgets; they are described in [Added integrations](../integrations.md).

## Gallery

| [![HBM](images/hbm.webp)](hbm.md)                       | [![NetMap](images/netmap.webp)](netmap.md)                                  |
| ------------------------------------------------------- | --------------------------------------------------------------------------- |
| [![PlayStation Network](images/psn.webp)](psn.md)       | [![Steam](images/steam.webp)](steam.md)                                     |
| [![Wargaming](images/wargaming.webp)](wargaming.md)     | [![Battle.net](images/battlenet.webp)](battlenet.md)                        |
| [![Xbox](images/xbox.webp)](xbox.md)                    | [![RetroAchievements](images/retroachievements.webp)](retroachievements.md) |
| [![Riot Games](images/riot.webp)](riot.md)              | [![Nintendo Switch](images/nintendo.webp)](nintendo.md)                     |
| [![GOG](images/gog.webp)](gog.md)                       | [![Dozzle](images/dozzle.webp)](dozzle.md)                                  |
| [![RustDesk](images/rustdesk.webp)](rustdesk.md)        | [![Plex](images/plex.webp)](plex.md)                                        |
| [![Jellyfin / Emby](images/jellyfin.webp)](jellyfin.md) | [![qBittorrent](images/qbittorrent.webp)](qbittorrent.md)                   |
| [![Immich](images/immich.webp)](immich.md)              | [![Portainer](images/portainer.webp)](portainer.md)                         |

## How to add a widget

The same steps for every widget below:

1. Press the **pencil** at the bottom of the page. The first change on a device asks for the editing password.
2. Open a section and choose a shortcut, or press **Add shortcut**.
3. Enter the name and the address. **Find an icon** picks the icon by itself.
4. In **Widget** choose the one you need. Its fields appear below, with a hint where to get the key and a link to that page.
5. Under **Values to show** choose up to four numbers. With none chosen, the widget shows its usual ones.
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

`extended` stands for the extended look of Plex, Jellyfin, Emby, qBittorrent, Immich and Portainer. Then put `image: homepage:widgets` into your compose file; the configuration stays where it was. The script was checked with the source of Homepage 2.11.0. In a fork that changed the same places it stops and names the file.

There is no form there, so the configuration is written by hand, as in the examples. The code is under [GPL-3.0](../../LICENSE), like Homepage: a fork that you publish has to stay under it and say where the code comes from.

The third way is to change one line, `image`, to [SPDpage](../../README.md): it reads the same files.

---

Useful? You can [buy me a coffee](https://buymeacoffee.com/spdpc) ☕. Something does not work? [Write here](https://github.com/spdpcbuild-dev/spdpage/issues).
