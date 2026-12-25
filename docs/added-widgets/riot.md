**English** | [Polski](riot.pl.md) · [All added widgets](README.md)

# Riot Games

![Riot Games](images/riot.webp)

League of Legends: rank, league points, victories, level and the last matches with champions; for friends also whether they are in a match. The tile uses the official [Riot Games API](https://developer.riotgames.com) and only reads.

## In SPDpage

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

## In the original Homepage

The rank, with the `customapi` widget. It needs your **PUUID**: on [this page](https://developer.riotgames.com/apis#account-v1/GET_getByRiotId) enter your name and tag, press **Execute request** and copy `puuid`. It belongs to the key, so with a key of another application it has to be copied again.

```yaml
- Games:
    - League of Legends:
        icon: league-of-legends.png
        widgets:
          - type: customapi
            url: https://eun1.api.riotgames.com/lol/league/v4/entries/by-puuid/YOUR_PUUID
            headers:
              X-Riot-Token: RGAPI-YOUR-KEY
            refreshInterval: 600000
            mappings: # 0 is the first queue you are ranked in, 1 the second
              - field: 0.queueType
                label: Queue
                remap:
                  - value: RANKED_SOLO_5x5
                    to: Solo/Duo
                  - value: RANKED_FLEX_SR
                    to: Flex
              - field: 0.tier
                label: Rank
              - field: 0.rank
                label: Division
              - field: 0.leaguePoints
                label: League points
          - type: customapi
            url: https://eun1.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/YOUR_PUUID
            headers:
              X-Riot-Token: RGAPI-YOUR-KEY
            refreshInterval: 3600000
            mappings:
              - field: summonerLevel
                label: Level
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage riot
```

The configuration is then the one from **In SPDpage**.
