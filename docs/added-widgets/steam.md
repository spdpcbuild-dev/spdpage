**English** | [Polski](steam.pl.md) · [All added widgets](README.md)

# Steam

![Steam](images/steam.webp)

Who is online on Steam and what they play, level, number of games, time played and recently played games. The tile uses the official [Steam Web API](https://steamcommunity.com/dev) and only reads.

## In SPDpage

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

## In the original Homepage

Without pictures and friends, with the `customapi` widget. It needs your **SteamID**, 17 digits: in Steam open **Account details**, it stands under your name.

```yaml
- Games:
    - Steam:
        icon: steam.png
        href: https://steamcommunity.com/profiles/76561190000000000
        widgets:
          - type: customapi # who you are, whether you are online and what you play
            url: https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=YOUR_STEAM_KEY&steamids=76561190000000000
            refreshInterval: 60000
            mappings:
              - field: response.players.0.personaname
                label: Player
              - field: response.players.0.personastate
                label: Status
                remap:
                  - value: 0
                    to: Offline
                  - value: 1
                    to: Online
                  - any: true
                    to: Away
              - field: response.players.0.gameextrainfo
                label: Plays
          - type: customapi # level
            url: https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?key=YOUR_STEAM_KEY&steamid=76561190000000000
            refreshInterval: 3600000
            mappings:
              - field: response.player_level
                label: Level
          - type: customapi # number of games
            url: https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=YOUR_STEAM_KEY&steamid=76561190000000000&include_played_free_games=1
            refreshInterval: 3600000
            mappings:
              - field: response.game_count
                label: Games
          - type: customapi # played in the last two weeks
            url: https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=YOUR_STEAM_KEY&steamid=76561190000000000
            refreshInterval: 3600000
            display: dynamic-list
            mappings:
              items: response.games
              name: name
              label: playtime_2weeks
              suffix: min
              limit: 5
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage steam
```

The configuration is then the one from **In SPDpage**.
