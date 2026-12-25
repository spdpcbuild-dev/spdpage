**English** | [Polski](gog.pl.md) · [All added widgets](README.md)

# GOG

![GOG](images/gog.webp)

Number of games, hours, achievements and recently played games. No key is needed. GOG has no public API for this, so the tile reads the public page of the profile; when GOG changes the page, the tile may stop working until it is corrected.

## In SPDpage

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

## In the original Homepage

Only the recently played games, with the `customapi` widget. The time stands under the number of your account: open the address from `url` in the browser and copy the digits that follow `"stats":{`.

```yaml
- Games:
    - GOG:
        href: https://www.gog.com/u/Name
        widget:
          type: customapi
          url: https://www.gog.com/u/Name/games/stats?sort=recent_playtime&order=desc&page=1
          headers:
            User-Agent: Mozilla/5.0
          refreshInterval: 3600000
          display: dynamic-list
          mappings:
            items: _embedded.items
            name: game.title
            label: stats.40000000000000000.playtime # the number of your account; the time is in minutes
            scale: 60
            format: duration
            limit: 5
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage gog
```

The configuration is then the one from **In SPDpage**.
