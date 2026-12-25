**English** | [Polski](integrations.pl.md)

# Added integrations (widgets)

What SPDpage connects to beyond the widgets of Homepage. Homepage's own widgets are described in its [documentation](https://gethomepage.dev/widgets/).

| Integration                                 | Where it shows          | What it gives                                                    | Needs                       |
| ------------------------------------------- | ----------------------- | ---------------------------------------------------------------- | --------------------------- |
| [HBM](#hbm)                                 | service tile            | backups: successful, with warnings, failed; alarms               | API key                     |
| [NetMap](#netmap)                           | tile of a service       | devices in the network: all, online, offline; response time      | API key                     |
| [PSN](#psn)                                 | service tile            | PlayStation Network: who plays what, trophies, recent games      | key from the browser        |
| [Steam](#steam)                             | service tile            | who plays what, level, games and time played                     | free API key                |
| [Wargaming](#wargaming)                     | service tile            | World of Tanks, Warships and Blitz: battles, victories, vehicles | free application ID         |
| [Battle.net](#battlenet)                    | service tile            | World of Warcraft, Diablo III, StarCraft II                      | free client ID and secret   |
| [Xbox](#xbox)                               | service tile            | who plays what, gamerscore, achievements, recent games           | free OpenXBL key            |
| [RetroAchievements](#retroachievements)     | service tile            | points, place, games mastered and beaten                         | free API key                |
| [Riot](#riot)                               | service tile            | League of Legends: rank, victories, last matches                 | free API key                |
| [Nintendo](#nintendo)                       | service tile            | Nintendo Switch: what is played now and for how long             | address from nxapi          |
| [GOG](#gog)                                 | service tile            | games, hours, achievements, recent games                         | none, a public profile      |
| [Dozzle](#dozzle)                           | service tile            | containers: running, failing, with updates, the busiest          | none, or a login            |
| [RustDesk](#rustdesk)                       | service tile            | which computers are online, with a link to connect               | none                        |
| [Beszel hosts](#beszel-hosts)               | hosts panel             | processor, memory, temperature, uptime, every disk               | login and password          |
| [Glances hosts](#glances-hosts)             | hosts panel             | the same                                                         | address, and a login if set |
| [Drive health (SMART)](#drive-health-smart) | hosts panel             | state of each drive and signs of a coming failure                | Beszel or Scrutiny          |
| [Weather by town](#weather-by-town)         | row under the title     | weather for a town found by name                                 | nothing                     |
| [Notifications](#notifications)             | ntfy, Discord, Telegram | messages about hosts, temperatures, disks and drives             | a topic, webhook or bot     |

## Service widgets

### How to add a widget

The same steps for every widget below:

1. Press the **pencil** at the bottom of the page. The first change on a device asks for the editing password.
2. Open a section and choose a shortcut, or press **Add shortcut**.
3. Enter the name and the address. **Find an icon** picks the icon by itself.
4. In **Widget** choose the one you need. Its fields appear below, with a hint where to get the key and a link to that page.
5. Under **Values to show** choose up to four numbers. With none chosen, the widget shows its usual ones.
6. Press **Save**.

**When it does not work:** the address has to be reachable from the container of SPDpage, so use the address of the server in the network, not `localhost`. Keys stay on the server; a saved key is shown only as **Saved** and can be replaced, not read. **Undo last change** in the pencil takes back every change of tiles.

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

### Wargaming

World of Tanks, World of Warships and World of Tanks Blitz: battles, victories, average damage, rating, and the vehicles played last with your share of victories in each. The tile uses the official [Wargaming.net Public API](https://developers.wargaming.net) and only reads.

**1. Get the application ID.** Sign in at <https://developers.wargaming.net/applications/> with your Wargaming account and press **Add application**. Enter any name, for example `SPDpage`, choose the type **Mobile**, press **Add** and copy the ID of the application. Do not choose **Server**: it works only from addresses entered there, and a home address often changes.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Wargaming.net**, enter the ID, choose the game and the region, enter the nickname and save. For a second game add a second shortcut with the same ID. Under **Icon of the game** choose the original icon; it follows the game you pick. Your server downloads it once from the official page and keeps it.

```yaml
- Games:
    - World of Tanks:
        widget:
          type: wargaming
          key: YOUR_APPLICATION_ID
          game: wot # wot, wows or wotb
          region: eu # eu, com or asia
          player: Nickname
          friends: Name1, Name2 # optional
          games: 3 # optional, 0 to 10
          fields: ["battles", "wins", "damage", "rating"] # optional, up to four
```

| Field      | Meaning                                                                               | By default |
| ---------- | ------------------------------------------------------------------------------------- | ---------- |
| `battles`  | battles (random battles in Warships)                                                  | yes        |
| `wins`     | share of victories                                                                    | yes        |
| `damage`   | average damage in a battle                                                            | yes        |
| `rating`   | personal rating in World of Tanks, service level in Warships; Blitz does not give one | yes        |
| `frags`    | enemies destroyed in a battle                                                         | no         |
| `survived` | share of battles survived                                                             | no         |

**Good to know:** Wargaming tells when somebody played last, not whether they play now, so there is no green dot. World of Tanks does not give the date for each tank, so the tile shows those **played most**; Warships and Blitz show those **played recently**. A profile hidden in Warships shows dashes.

### Battle.net

A character of World of Warcraft, a profile of Diablo III or of StarCraft II. The tile uses the official [Battle.net API](https://develop.battle.net) and only reads. Blizzard gives nothing about who is online, or about Diablo IV and Overwatch.

**1. Get the client ID and secret.** Sign in at <https://develop.battle.net/access/clients>, create a client (any name; the address can be `http://localhost`) and copy **Client ID** and **Client Secret**. Your account needs the Battle.net authenticator.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Battle.net**, enter both and the player. The way the player is written tells the game:

| Game              | Player                                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| World of Warcraft | `Name-Realm`, or the address of the character, `https://worldofwarcraft.blizzard.com/…/character/eu/realm/name` |
| Diablo III        | `Name#1234`, your BattleTag                                                                                     |
| StarCraft II      | the address of the profile, `https://starcraft2.blizzard.com/…/profile/2/1/1234567`                             |

```yaml
- Games:
    - World of Warcraft:
        widget:
          type: battlenet
          clientId: YOUR_CLIENT_ID
          clientSecret: YOUR_CLIENT_SECRET
          player: Name-Realm
          region: eu # eu, us, kr or tw
          friends: Other-Realm, Third-Realm # optional, others from the same game; Name#1234 in Diablo III
          games: 3 # optional, length of the list, 0 to 10
```

| Game              | Numbers (`fields`)                                                                                                               | List                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| World of Warcraft | `level`, `itemLevel`, `achievements` (points), `mythic` (Mythic+ rating)                                                         | best Mythic+ keys this week                                                         |
| Diablo III        | `paragon`, `rift` (best solo Greater Rift), `elites` and `monsters` (killed), `heroes`, `season` (paragon in the season), `acts` | the newest hero with damage, toughness, skills and equipment; then the other heroes |
| StarCraft II      | `league` (1v1), `matches`, `seasonMatches`, `points` (achievements)                                                              | last matches                                                                        |

In Diablo III the name of the newest hero opens its page on the site of the game. Point at a skill or an item to see its name; the colour of the frame shows the quality.

Numbers that belong to another game are replaced with those the game of this player has.

**If it does not work:** Blizzard forgets characters that nobody has played for a long time; sign in to the game once. A Diablo III profile appears after a hero has been played online.

### Xbox

Who is online and what they play, gamerscore, achievements and recently played games with hours. Microsoft gives no such API to private persons, so the tile asks [OpenXBL](https://xbl.io), an unofficial gateway, and only reads.

**1. Get the key.** Sign in at <https://xbl.io/console> with a Microsoft account and create an API key. The free plan gives 150 questions an hour; a tile asks about 50, no matter how many browsers are open, so one key is enough for two tiles. The key opens the Xbox account it was created with, and what you play goes through OpenXBL; a separate free account that is only a friend of the players is the safer way.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Xbox**, enter the key and save. Without a player the tile shows the owner of the key.

```yaml
- Games:
    - Xbox:
        widget:
          type: xbox
          key: YOUR_OPENXBL_KEY
          player: Gamertag # optional
          friends: all # optional: all or gamertags after commas
          games: 3 # optional, 0 to 10
```

| Field           | Meaning                                    | By default |
| --------------- | ------------------------------------------ | ---------- |
| `score`         | Gamerscore                                 | yes        |
| `achievements`  | achievements unlocked                      | yes        |
| `games`         | games ever played                          | yes        |
| `friendsOnline` | friends online, only when `friends` is set | yes        |

**Good to know:** the presence refreshes every 3 minutes and the games every 15. Friends are always those of the owner of the key. Some games do not report hours.

### RetroAchievements

Points, place in the ranking, games mastered and beaten, and the last games with their achievements. The tile uses the official [RetroAchievements API](https://api-docs.retroachievements.org) and only reads.

**1. Get the key.** Sign in, open <https://retroachievements.org/settings> and copy the **Web API Key**. It is free and has no end date.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **RetroAchievements**, enter the key and the name of the player and save.

```yaml
- Games:
    - RetroAchievements:
        widget:
          type: retroachievements
          key: YOUR_WEB_API_KEY
          player: Name
          friends: all # optional: all (those you follow) or names after commas
          games: 3 # optional, 0 to 10
```

| Field        | Meaning                             | By default |
| ------------ | ----------------------------------- | ---------- |
| `points`     | points in the hardcore mode         | yes        |
| `rank`       | place in the ranking                | yes        |
| `mastered`   | games with all achievements         | yes        |
| `beaten`     | games beaten                        | yes        |
| `softcore`   | points in the softcore mode         | no         |
| `truePoints` | RetroPoints, weighted by difficulty | no         |

**Good to know:** the site does not tell who plays now. Somebody whose game was seen in the last 10 minutes is shown as playing.

### Riot

League of Legends: rank, league points, victories, level and the last matches with champions; for friends also whether they are in a match. The tile uses the official [Riot Games API](https://developer.riotgames.com) and only reads.

**1. Get the key.** Sign in at <https://developer.riotgames.com>. The development key on the first page works for **24 hours**, enough for a test. For lasting use press **Register Product**, choose **Personal API Key** and describe the use in a sentence; Riot accepts it by hand, which may take some days.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Riot Games**, enter the key, the Riot ID with its ending (`Name#TAG`) and the region, and save.

```yaml
- Games:
    - League of Legends:
        widget:
          type: riot
          key: RGAPI-…
          player: Name#TAG
          region: eun1 # eun1, euw1, na1, br1, la1, la2, tr1, ru, me1, kr, jp1, oc1, sg2, tw2, vn2
          friends: Name#TAG, Name#TAG # optional
          games: 3 # optional, 0 to 10
```

| Field     | Meaning                                    | By default |
| --------- | ------------------------------------------ | ---------- |
| `rank`    | Solo/Duo rank                              | yes        |
| `lp`      | league points                              | yes        |
| `winRate` | share of victories in Solo/Duo this season | yes        |
| `level`   | level of the account                       | yes        |
| `matches` | Solo/Duo matches this season               | no         |
| `flex`    | Flex rank                                  | no         |

**Good to know:** Riot tells who is in a match, not who is online, so friends outside a match show their rank. The friends must play in the same region. Valorant is not there: Riot does not give its statistics to personal keys.

SPDpage is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties.

### Nintendo

What is played on a Nintendo Switch now, the time spent in that game and when it was played first. Nintendo has no public API, so the tile asks a presence server of [nxapi](https://github.com/samuelthomas2774/nxapi), an open source project, and only reads.

**1. Get the presence address.** Register at <https://nxapi-auth.fancy.org.uk>, add your Nintendo Switch account as described there and copy the address, `https://nxapi-presence.fancy.org.uk/api/presence/…`. On the console allow the friend named there to see your online status. This server belongs to a private person, and what you play goes through it; you can also run nxapi yourself and enter the address of your own server.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Nintendo Switch**, enter the address and save.

```yaml
- Games:
    - Nintendo Switch:
        widget:
          type: nintendo
          url: https://nxapi-presence.fancy.org.uk/api/presence/0123456789abcdef
          friends: https://…, https://… # optional, presence addresses of others
```

| Field    | Meaning                         | By default |
| -------- | ------------------------------- | ---------- |
| `played` | time spent in the present game  | yes        |
| `first`  | when this game was played first | yes        |
| `since`  | since when it is played now     | yes        |

**Good to know:** the numbers belong to the game that is running, so there are dashes when nobody plays. Nintendo gives no history of games.

### GOG

Number of games, hours, achievements and recently played games. No key is needed. GOG has no public API for this, so the tile reads the public page of the profile; when GOG changes the page, the tile may stop working until it is corrected.

**1. Open the profile to everyone.** Sign in, open <https://www.gog.com/account/settings/privacy> and let everyone see the profile, the games and the playtime. Check it in a private window: `https://www.gog.com/u/YourName`.

**2. Add the widget.** In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **GOG**, enter the name and save.

```yaml
- Games:
    - GOG:
        widget:
          type: gog
          player: Name
          friends: Name1, Name2 # optional
          games: 3 # optional, 0 to 10
```

| Field          | Meaning               | By default |
| -------------- | --------------------- | ---------- |
| `games`        | games owned           | yes        |
| `played`       | hours played          | yes        |
| `achievements` | achievements unlocked | yes        |

**Good to know:** hours count only games started through GOG Galaxy. The data refreshes every 15 minutes, and GOG does not tell who is online.

### Dozzle

Containers of all hosts that [Dozzle](https://dozzle.dev) sees: how many run, which have stopped or fail, which have a newer image, and which are the busiest. The tile only reads; it does not start, stop or update anything.

In SPDpage open **Edit**, choose or add a shortcut, set **Widget** to **Dozzle**, enter the address and save. The user name and password are needed only when Dozzle asks for them (its `simple` login).

```yaml
- Tools:
    - Dozzle:
        widget:
          type: dozzle
          url: http://192.168.1.10:8080
          username: name # optional
          password: password # optional
          list: all # optional: all, attention, none
```

| Field       | Meaning                       | By default |
| ----------- | ----------------------------- | ---------- |
| `running`   | running containers            | yes        |
| `stopped`   | stopped                       | yes        |
| `unhealthy` | unhealthy, restarting or dead | yes        |
| `updates`   | with a newer image            | yes        |
| `total`     | all containers                | no         |

**Good to know:** the number of updates comes from the check that Dozzle does itself; when it is switched off there, the number stays 0. Logins through another service (OIDC, a proxy) are not supported.

### RustDesk

Which computers are online on your own [RustDesk](https://rustdesk.com) server. A click opens RustDesk with that computer. It works with the free server too, without an account or a key: the tile asks the same question as the RustDesk app does for its list.

Set **Widget** to **RustDesk**, enter the address of the ID server (`hbbs`) and the numbers of the devices, with names if you like.

```yaml
- Tools:
    - RustDesk:
        widget:
          type: rustdesk
          url: 192.168.1.10
          devices: PC=123456789, Laptop=987654321
```

| Field     | Meaning                            | By default |
| --------- | ---------------------------------- | ---------- |
| `online`  | computers online                   | yes        |
| `offline` | computers offline                  | yes        |
| `devices` | all on the list                    | yes        |
| `relay`   | whether the relay (`hbbr`) answers | yes        |

**Good to know:** SPDpage needs access to ports 21115 and 21117. Enter the address of the server in the network, not `localhost`: from there the server expects its own console. The free server gives no names and no list of devices, so the numbers have to be entered. Everybody who opens the page sees them; connecting still needs the password of the computer.

## Extended tiles

Some widgets of Homepage have a second look here. In the form of the shortcut set **Look of the tile** to **Extended: lists and pictures**; the address and the key stay the same. In YAML it is one line, `extended: true`, which the original Homepage ignores.

| Widget               | What is added                                                                                                                 |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Plex, Jellyfin, Emby | what is playing with the poster, the person, the progress and the time left; recently added titles                            |
| qBittorrent          | downloads with a progress bar, speed and time left; finished lately                                                           |
| Immich               | photos of this day from earlier years, or a few random ones. The key needs `memory.read`, `asset.read` and `asset.view`       |
| Portainer            | every environment with running and all containers, stacks and the size of images; containers that need a look; stopped stacks |

Pictures come through SPDpage, so the keys never reach the browser. The photos and titles are seen by everybody who can open the page.

### Plex

What is playing with the poster, the person, the device, the progress and the time left, and whether Plex is transcoding; below, titles added lately.

1. In Plex Web open any title, choose **Get Info > View XML**. The address of the page that opens ends with `X-Plex-Token=`; what follows is the key.
2. In the form of the shortcut set **Widget** to **Plex**, enter the address of the server, for example `http://192.168.1.10:32400`, and the key.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Plex:
        widget:
          type: plex
          url: http://192.168.1.10:32400
          key: YOUR_TOKEN
          extended: true
```

### Jellyfin

The same for Jellyfin and Emby. The usual list of what is playing is then switched off, so nothing is shown twice.

1. In Jellyfin open **Dashboard > API Keys** and add a key; in Emby **Settings > API Keys**.
2. Set **Widget** to **Jellyfin** or **Emby**, enter the address and the key. For Jellyfin 10.12 and newer set `version` to `2`.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Jellyfin:
        widget:
          type: jellyfin
          url: http://192.168.1.10:8096
          key: YOUR_KEY
          version: 2 # Jellyfin 10.12 and newer
          extended: true
```

### qBittorrent

Up to six downloads with a progress bar, size, speed and time left, then those that wait; below, the three finished last.

1. In qBittorrent open **Options > Web UI** and check the user name and password.
2. Set **Widget** to **qBittorrent** and enter the address of the Web UI, the user name and the password.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - qBittorrent:
        widget:
          type: qbittorrent
          url: http://192.168.1.10:8080
          username: name
          password: password
          extended: true
```

### Immich

Six photos taken on this day in earlier years, with the year on each. On a day without any, six random ones.

1. Sign in to Immich as an administrator, open **Account Settings > API Keys** and create a key. Give it all permissions, or only these: `server.statistics` for the numbers, `memory.read`, `asset.read` and `asset.view` for the photos.
2. Set **Widget** to **Immich**, enter the address and the key, and set `version` to `2` (Immich 1.118 and newer).
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Immich:
        widget:
          type: immich
          url: http://192.168.1.10:2283
          key: YOUR_KEY
          version: 2
          extended: true
```

**Remember:** the photos belong to the owner of the key and are seen by everybody who opens the page.

### Portainer

Every environment of this Portainer with running and all containers, stacks and the size of images; below, containers that are unhealthy, restarting or stopped, and stopped stacks.

1. In Portainer open **My account > Access tokens**, add a token and copy it at once: it is shown only then. The tile sees the environments its owner sees.
2. Open the environment and read its number from the address: in `#!/2/docker/dashboard` it is `2`. The numbers at the top of the tile count this one.
3. Set **Widget** to **Portainer** and enter the address, the number as `env` and the token.
4. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Tools:
    - Portainer:
        widget:
          type: portainer
          url: https://192.168.1.10:9443
          env: 2
          key: ptr_YOUR_TOKEN
          extended: true
```

**Good to know:** the free edition of Portainer does not tell which images have an update; the [Dozzle](#dozzle) tile does. A certificate of its own, as on port 9443, is accepted.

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
