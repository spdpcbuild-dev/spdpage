**English** | [Polski](wargaming.pl.md) · [All added widgets](README.md)

# Wargaming

![Wargaming](images/wargaming.webp)

World of Tanks, World of Warships and World of Tanks Blitz: battles, victories, average damage, rating, and the vehicles played last with your share of victories in each. The tile uses the official [Wargaming.net Public API](https://developers.wargaming.net) and only reads.

## In SPDpage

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

## In the original Homepage

Without vehicles and percentages, with the `customapi` widget. It needs the number of your account: open this address in the browser, with your own application ID and name, and copy `account_id`:

```text
https://api.worldoftanks.eu/wot/account/list/?application_id=YOUR_APPLICATION_ID&type=exact&search=YourName
```

```yaml
- Games:
    - World of Tanks:
        href: https://worldoftanks.eu
        widget:
          type: customapi
          url: https://api.worldoftanks.eu/wot/account/info/?application_id=YOUR_APPLICATION_ID&account_id=500000000
          refreshInterval: 600000
          mappings: # the number of the account stands in every field too
            - field: data.500000000.statistics.all.battles
              label: Battles
              format: number
            - field: data.500000000.statistics.all.wins
              label: Victories
              format: number
            - field: data.500000000.global_rating
              label: Rating
              format: number
            - field: data.500000000.last_battle_time
              label: Last battle
              scale: 1000
              format: relativeDate
```

For **World of Warships** use `https://api.worldofwarships.eu/wows/account/info/` and `statistics.pvp` instead of `statistics.all`; `leveling_tier` stands in place of `global_rating`. For **Blitz** use `https://api.wotblitz.eu/wotb/account/info/`. In other regions `.eu` becomes `.com` or `.asia`.

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage wargaming
```

The configuration is then the one from **In SPDpage**.
