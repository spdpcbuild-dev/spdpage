**English** | [Polski](retroachievements.pl.md) · [All added widgets](README.md)

# RetroAchievements

![RetroAchievements](images/retroachievements.webp)

Points, place in the ranking, games mastered and beaten, and the last games with their achievements. The tile uses the official [RetroAchievements API](https://api-docs.retroachievements.org) and only reads.

## In SPDpage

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

## In the original Homepage

With the `customapi` widget, without pictures:

```yaml
- Games:
    - RetroAchievements:
        href: https://retroachievements.org/user/Name
        widgets:
          - type: customapi
            url: https://retroachievements.org/API/API_GetUserSummary.php?u=Name&g=0&a=0&y=YOUR_WEB_API_KEY
            refreshInterval: 600000
            mappings:
              - field: TotalPoints
                label: Points
                format: number
              - field: Rank
                label: Place
                format: number
          - type: customapi
            url: https://retroachievements.org/API/API_GetUserAwards.php?u=Name&y=YOUR_WEB_API_KEY
            refreshInterval: 3600000
            mappings:
              - field: MasteryAwardsCount
                label: Mastered
              - field: BeatenHardcoreAwardsCount
                label: Beaten
          - type: customapi
            url: https://retroachievements.org/API/API_GetUserRecentlyPlayedGames.php?u=Name&c=5&y=YOUR_WEB_API_KEY
            refreshInterval: 600000
            display: dynamic-list
            mappings:
              name: Title
              label: ConsoleName
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage retroachievements
```

The configuration is then the one from **In SPDpage**.
