**English** | [Polski](xbox.pl.md) · [All added widgets](README.md)

# Xbox

![Xbox](images/xbox.webp)

Who is online and what they play, gamerscore, achievements and recently played games with hours. Microsoft gives no such API to private persons, so the tile asks [OpenXBL](https://xbl.io), an unofficial gateway, and only reads.

## In SPDpage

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

## In the original Homepage

Gamerscore and recent games, with the `customapi` widget. It needs your **XUID**, the number of your account: it is the first `id` in the answer of `https://xbl.io/api/v2/account`, which you can try out in the [console of OpenXBL](https://xbl.io/console).

```yaml
- Games:
    - Xbox:
        icon: xbox.png
        href: https://www.xbox.com
        widgets:
          - type: customapi
            url: https://xbl.io/api/v2/search/YourGamertag
            headers:
              X-Authorization: YOUR_OPENXBL_KEY
              Accept: application/json
            refreshInterval: 3600000 # the free plan allows 150 questions an hour, and every open browser asks
            mappings:
              - field: people.0.gamertag
                label: Player
              - field: people.0.gamerScore
                label: Gamerscore
                format: number
          - type: customapi
            url: https://xbl.io/api/v2/player/titleHistory/2533270000000000
            headers:
              X-Authorization: YOUR_OPENXBL_KEY
              Accept: application/json
            refreshInterval: 3600000
            display: dynamic-list
            mappings:
              items: titles
              name: name
              label: titleHistory.lastTimePlayed
              format: relativeDate
              limit: 5
```

If only dashes appear, OpenXBL has wrapped its answer: write `content.people.0.gamertag`, `content.people.0.gamerScore` and `content.titles`.

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage xbox
```

The configuration is then the one from **In SPDpage**.
