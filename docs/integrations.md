**English** | [Polski](integrations.pl.md)

# Added integrations (widgets)

What SPDpage connects to beyond the widgets of Homepage. Homepage's own widgets are described in its [documentation](https://gethomepage.dev/widgets/).

| Integration                                 | Where it shows          | What it gives                                        | Needs                       |
| ------------------------------------------- | ----------------------- | ---------------------------------------------------- | --------------------------- |
| [Beszel hosts](#beszel-hosts)               | hosts panel             | processor, memory, temperature, uptime, every disk   | login and password          |
| [Glances hosts](#glances-hosts)             | hosts panel             | the same                                             | address, and a login if set |
| [Drive health (SMART)](#drive-health-smart) | hosts panel             | state of each drive and signs of a coming failure    | Beszel or Scrutiny          |
| [Weather by town](#weather-by-town)         | row under the title     | weather for a town found by name                     | nothing                     |
| [Notifications](#notifications)             | ntfy, Discord, Telegram | messages about hosts, temperatures, disks and drives | a topic, webhook or bot     |

## Widgets

<a id="extended-tiles"></a>Each has a page of its own, with a picture and a configuration also for the original Homepage: **[all added widgets](added-widgets/README.md)**.

**Game platforms**

- <a id="battlenet"></a>[Battle.net](added-widgets/battlenet.md): Diablo III with the hero and equipment, World of Warcraft, StarCraft II
- <a id="gog"></a>[GOG](added-widgets/gog.md): games, hours, achievements, recent games
- <a id="riot"></a>[League of Legends](added-widgets/riot.md): rank, victories, last matches
- <a id="nintendo"></a>[Nintendo Switch](added-widgets/nintendo.md): what is played now and for how long
- <a id="psn"></a>[PlayStation Network](added-widgets/psn.md): who plays what, trophies, PlayStation Plus, recent games
- <a id="retroachievements"></a>[RetroAchievements](added-widgets/retroachievements.md): points, place, games mastered and beaten
- <a id="steam"></a>[Steam](added-widgets/steam.md): who plays what, level, games and time played
- <a id="wargaming"></a>[Wargaming](added-widgets/wargaming.md): battles, victories and vehicles in World of Tanks, Warships and Blitz
- <a id="xbox"></a>[Xbox](added-widgets/xbox.md): who plays what, gamerscore, achievements, recent games

**Media and photos**

- <a id="immich"></a>[Immich](added-widgets/immich.md): photos of this day from earlier years
- <a id="jellyfin"></a>[Jellyfin / Emby](added-widgets/jellyfin.md): what is playing with posters and progress, titles added lately
- <a id="plex"></a>[Plex](added-widgets/plex.md): what is playing with posters and progress, titles added lately
- <a id="qbittorrent"></a>[qBittorrent](added-widgets/qbittorrent.md): downloads with progress, waiting and finished ones

**Network and remote access**

- <a id="netmap"></a>[NetMap](added-widgets/netmap.md): devices in the network, online and offline, response time
- <a id="rustdesk"></a>[RustDesk](added-widgets/rustdesk.md): which computers are online, with a link to connect

**Servers, containers and backups**

- <a id="dozzle"></a>[Dozzle](added-widgets/dozzle.md): containers that run, fail or have an update, and the busiest ones
- <a id="hbm"></a>[HBM](added-widgets/hbm.md): backups: successful, with warnings and failed; alarms
- <a id="portainer"></a>[Portainer](added-widgets/portainer.md): every environment, containers that need a look, stacks

## Pages for the family

A simple page at an address of its own, for example `http://192.168.1.10:2233/dom`: a name, a clock, the weather, a search field and large tiles. No editing, no hosts, no messages about errors. It is made in the browser: **Edit > Pages for the family > Add a page**. Up to 10 pages, each with its own name, theme and wallpaper.

- **What it shows** is chosen with switches, for every tile and bookmark: **Here** puts it on this page, **Main** keeps it on the main one. What is off under Main is seen only here.
- **Numbers and lists on tiles** can be switched off; the tiles then show only the icon and the name.
- **Moving from another Homepage:** open the saved page in the editor, then **Import from another Homepage**, and choose its `services.yaml`, `bookmarks.yaml` and `settings.yaml` together. A tile with the same address or name is only switched on, the rest is added for this page alone. The name of the page, icons of sections and a background with an internet address come along; pictures from the old `images` folder have to be uploaded again.
- **The weather** comes from the header widgets, so one has to be there.

It is a simpler view, not a lock: whoever knows the main address can still open it. In the files these are two lines of a tile, `showOn: dom` and `onMain: false`, and `spdpage/pages.json`; the backup takes them along.

## Hosts panel

Both are set under **Edit > Hosts and disks > Add host**. There can be up to 10 hosts, each always visible or under the **Other hosts** button. When a host does not answer, the page says why.

### Beszel hosts

For machines that a [Beszel](https://beszel.dev/) hub already watches. Nothing has to be installed.

1. **Source of data:** Beszel. **Address:** the Beszel page, such as `http://192.168.1.10:8090`.
2. **User name** and **Password** of a Beszel account. An account that only signs in through GitHub or Google has no password, so create an ordinary one and share the system with it.
3. **System name in Beszel**, exactly as Beszel shows it.
4. **Disks:** leave empty to see all.

```yaml
# hosts.yaml
- Mini PC:
    type: beszel
    url: http://192.168.1.10:8090
    username: me@example.com
    password: YOUR_PASSWORD
    system: minipc
    disks: # optional, by the names Beszel shows
      - /
      - path: Films
        group: USB disks
```

The Beszel agent reports only the system disk until the others are added to it. In Docker, mount a folder of each disk, with the name to show after the double underscore, then restart the agent:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Films:ro
```

As a system service, set `EXTRA_FILESYSTEMS=/mnt/disk1__Films`. More in the [Beszel documentation](https://beszel.dev/guide/additional-disks).

### Glances hosts

For any machine that runs [Glances](https://github.com/nicolargo/glances) in web server mode:

```bash
docker run -d --name glances --restart unless-stopped \
  --network host --pid host \
  -v /:/rootfs:ro \
  -e GLANCES_OPT="-w" \
  nicolargo/glances:latest
```

Then add a host with **Source of data:** Glances and the address `http://IP-OF-THE-MACHINE:61208`.

```yaml
# hosts.yaml
- Raspberry Pi:
    type: glances
    url: http://192.168.1.11:61208
    version: 4
    disks: # optional
      - path: /rootfs
        name: System
```

Glances shows system data to anyone who can reach that port, so do not open it to the internet.

### Drive health (SMART)

Below the volumes each host can show its drives: healthy, signs of failure or failing, with temperature and hours of work. Signs of failure are counters that stay at zero on a healthy drive (reallocated, pending and unreadable sectors, uncorrectable and media errors), used-up spare blocks and wear from 90%. They warn of trouble but cannot promise that a drive without them will last, so keep a backup anyway.

SPDpage cannot ask the drives by itself, so it takes the readings from one of these:

**Beszel** shows them by itself for hosts read from Beszel, once its agent has access to the drives ([Beszel's guide](https://beszel.dev/guide/smart-data)):

```yaml
# compose of the Beszel agent on that machine
services:
  beszel-agent:
    image: henrygd/beszel-agent:alpine # the plain image has no smartctl; -intel and -nvidia have it
    devices:
      - /dev/sda:/dev/sda
      - /dev/nvme0:/dev/nvme0
    cap_add:
      - SYS_RAWIO # SATA
      - SYS_ADMIN # NVMe
```

For the local machine or a Glances host, open it in **Edit > Hosts and disks** and set **Drive health (SMART)** to **From Beszel** with the system's name there. The login of your first Beszel host is used.

**[Scrutiny](https://github.com/AnalogJ/scrutiny)** works for the local machine and Glances hosts: choose **From Scrutiny** and enter its address, such as `http://192.168.1.10:8080`. When Scrutiny watches several machines, add the host ID set in its collector. It has been tested with sample data only.

```yaml
# hosts.yaml
- NAS:
    type: local
    smart: beszel # or scrutiny; "hide" on a Beszel host hides them
    smartSystem: nas # name in Beszel, or host ID in Scrutiny
    # smartUrl: http://192.168.1.10:8080 # Scrutiny only
```

## Header widgets

### Weather by town

The weather widgets come from Homepage; SPDpage adds the search for a town, so no coordinates are needed. **Edit > Header widgets > Add header widget**, choose **Weather (Open-Meteo, no key)**, type the town, press **Search**, tap the right one and save. The names come from [Open-Meteo](https://open-meteo.com/) and GeoNames, so SPDpage needs internet for the search.

## Notifications

**Edit > Notifications** sends a message when a host stops answering, a temperature or a disk passes its limit, SMART reports a drive with signs of failure, and when things are fine again. Everything is off until you switch a channel on. **Send a test** checks it before you save.

| Channel                           | What you need                                                                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [ntfy](https://ntfy.sh/)          | the address of the server, a topic, and an access token if the topic is protected. On the public ntfy.sh anyone who knows the topic can read it |
| [Discord](https://discord.com/)   | a webhook address: channel settings > **Integrations > Webhooks > New Webhook > Copy Webhook URL**                                              |
| [Telegram](https://telegram.org/) | a bot token from [@BotFather](https://t.me/BotFather) (`/newbot`) and a chat ID. Write to your bot first, otherwise it may not write to you     |

The settings are kept in `config/spdpage/alerts.json`, readable only by the container's user. Tokens are never sent to the browser.
