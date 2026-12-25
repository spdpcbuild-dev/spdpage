**English** | [Polski](integrations.pl.md)

# Added integrations (widgets)

What SPDpage connects to beyond the widgets of Homepage. Homepage's own widgets are described in its [documentation](https://gethomepage.dev/widgets/).

| Integration                                 | Where it shows          | What it gives                                               | Needs                       |
| ------------------------------------------- | ----------------------- | ----------------------------------------------------------- | --------------------------- |
| [HBM](#hbm)                                 | service tile            | backups: successful, with warnings, failed; alarms          | API key                     |
| [NetMap](#netmap)                           | tile of a service       | devices in the network: all, online, offline; response time | API key                     |
| [PSN](#psn)                                 | service tile            | PlayStation Network: who plays what, trophies, recent games | key from the browser        |
| [Steam](#steam)                             | service tile            | who plays what, level, games and time played                | free API key                |
| [Beszel hosts](#beszel-hosts)               | hosts panel             | processor, memory, temperature, uptime, every disk          | login and password          |
| [Glances hosts](#glances-hosts)             | hosts panel             | the same                                                    | address, and a login if set |
| [Drive health (SMART)](#drive-health-smart) | hosts panel             | state of each drive and signs of a coming failure           | Beszel or Scrutiny          |
| [Weather by town](#weather-by-town)         | row under the title     | weather for a town found by name                            | nothing                     |
| [Notifications](#notifications)             | ntfy, Discord, Telegram | messages about hosts, temperatures, disks and drives        | a topic, webhook or bot     |

## Service widgets

### HBM

[HBM](https://github.com/spdpcbuild-dev/hbm) (HomeLab Backup Manager) runs and watches Borg backups of several machines.

**1. Create the key.** In HBM open **Settings > Homepage**, generate a key and copy it at once: it is shown only then. It only allows reading the numbers below, without names of machines or files.

**2. Add the widget.** In SPDpage open **Edit**, pick or add the shortcut to HBM, choose **HBM** under **Widget**, enter the address and the key, save.

```yaml
- Backup:
    - HBM:
        icon: https://hbm.example.com/icons/hbm.png
        href: https://hbm.example.com
        widget:
          type: hbm
          url: https://hbm.example.com
          key: your_api_key
          fields: ["passed", "warning", "failed", "alarms"] # optional
```

Shown by default: `passed`, `warning` and `failed` backups over the number of days set for the HBM dashboard, and `alarms`. Also available: `hosts`, `queued` and `schedules`.

**When it does not work:** `url` is the address of HBM itself, without `/api`. Error 401 means a wrong or revoked key: generate a new one.

### NetMap

[NetMap](https://github.com/xoriin/NetMap) keeps a map and an inventory of the network and checks which devices answer. SPDpage needs a NetMap version with API keys (checked against the source of 1.8.3).

**1. Create a key.** In NetMap open **Profile > API keys**, create a key and copy it at once: it is shown only then. The key has the rights of its owner, so make a separate user with the **Viewer** role, which can only read.

**2. Add the widget.** In SPDpage open **Edit**, choose or add the NetMap shortcut, set **Widget** to **NetMap**, enter the address and the key, then save.

The same in `services.yaml`:

```yaml
- Network:
    - NetMap:
        icon: netmap.png
        href: http://192.168.1.10:8080
        widget:
          type: netmap
          url: http://192.168.1.10:8080
          key: nm_your_api_key
          fields: ["total", "online", "offline", "latency"] # optional
```

| Field       | Meaning                                            | By default |
| ----------- | -------------------------------------------------- | ---------- |
| `total`     | all devices in the inventory, except disabled ones | yes        |
| `online`    | devices that answer                                | yes        |
| `offline`   | devices that do not answer                         | yes        |
| `latency`   | average response time of the last hour             | yes        |
| `unhealthy` | devices in another state than NetMap expects       | no         |
| `paused`    | devices whose checks are paused                    | no         |

**If it does not work:** `url` is the address of NetMap itself, without `/api`. A key that was revoked, has expired or was copied incompletely gives an error 401: create a new one. NetMap allows 120 requests a minute for a key, which is plenty.

### PSN

PlayStation Network: who is online and what they play, trophies, PlayStation Plus and recently played games. Sony has no public API for this, so the tile asks the same addresses as Sony's phone app, [described by the community](https://andshrew.github.io/PlayStation-Trophies/). It only reads. Sony does not support such use and can change it without notice; then the tile stops until it is corrected.

**1. Choose the account.** The key is as good as the password of its account, and it also goes into the ZIP backup. The safer way is a separate free account that is only a friend of the players; enter the player to show under **Player shown**. With your own account the tile works at once.

**2. Get the key.** Open a private window of the browser and sign in at [playstation.com](https://www.playstation.com). In the same window open <https://ca.account.sony.com/api/v1/ssocookie> and copy the 64 characters after `npsso`. Close the window **without signing out**: signing out ends the key.

**3. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **PlayStation Network**, paste the key and save.

```yaml
- Games:
    - PlayStation:
        icon: playstation.png
        href: https://www.playstation.com
        widget:
          type: psn
          key: YOUR_NPSSO
          player: OnlineID # optional, another player instead of the owner of the key
          friends: Name1, Name2 # optional, or all: every friend who is online
          games: 3 # optional, 0 to 10
          fields: ["level", "platinum", "trophies", "plus"] # optional, up to four
```

| Field      | Meaning                                     | By default |
| ---------- | ------------------------------------------- | ---------- |
| `level`    | trophy level                                | yes        |
| `platinum` | platinum trophies                           | yes        |
| `trophies` | all trophies                                | yes        |
| `plus`     | whether PlayStation Plus is active          | yes        |
| `progress` | way to the next level                       | no         |
| `gold`     | gold trophies; also `silver` and `bronze`   | no         |
| `friends`  | how many people from **friends** are online | no         |

**The key lasts about two months.** The tile reminds you a week before and has a link to get a new one. PlayStation does not give the age of a key, so SPDpage counts from the day it first saw it (a note in `config/spdpage/psn.json`, without the key).

**If it does not work:** a new key made with the same account ends the previous one, so the same account cannot serve Home Assistant and SPDpage with two keys. Dashes instead of numbers mean the player keeps them private: on the console set them to be seen by friends. Data is read once a minute, however many browsers show the page; PlayStation allows 300 questions in 15 minutes.

### Steam

Who is online on Steam and what they play, level, number of games, time played and recently played games. The tile uses the official [Steam Web API](https://steamcommunity.com/dev) and only reads.

**1. Get the key.** Sign in at <https://steamcommunity.com/dev/apikey>. As the domain enter any name, for example `localhost`. Steam gives keys only to accounts that have bought something and use Steam Guard on a phone. The key has no end date; keep it to yourself.

**2. Show the games.** In Steam open **Edit profile > Privacy settings** and set **My profile** and **Game details** to **Public**. Without it the tile shows dashes. For the list of friends set **Friends list** to **Public** too.

**3. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Steam**, enter the key and the address of the profile, and save.

```yaml
- Games:
    - Steam:
        icon: steam.png
        href: https://store.steampowered.com
        widget:
          type: steam
          key: YOUR_STEAM_KEY
          player: https://steamcommunity.com/id/name # or the SteamID
          friends: all # optional: all friends online, or names after commas
          games: 3 # optional, 0 to 10
          fields: ["level", "games", "played", "lately"] # optional, up to four
```

| Field      | Meaning                                     | By default |
| ---------- | ------------------------------------------- | ---------- |
| `level`    | Steam level                                 | yes        |
| `games`    | games owned                                 | yes        |
| `played`   | time played in all games                    | yes        |
| `lately`   | time played in the last two weeks           | yes        |
| `progress` | way to the next level                       | no         |
| `friends`  | how many people from **friends** are online | no         |

**If it does not work:** "Steam does not accept the key" means it was copied incompletely or revoked. For a player who cannot be found enter the whole address of the profile. Data is read once a minute, however many browsers show the page; Steam allows 100,000 questions a day.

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
