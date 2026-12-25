**English** | [Polski](battlenet.pl.md) · [All added widgets](README.md)

# Battle.net

![Battle.net](images/battlenet.webp)

A character of World of Warcraft, a profile of Diablo III or of StarCraft II. The tile uses the official [Battle.net API](https://develop.battle.net) and only reads. Blizzard gives nothing about who is online, or about Diablo IV and Overwatch.

## In SPDpage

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

## In the original Homepage

Battle.net wants the ID and the secret exchanged for a key that works for a day, which `customapi` cannot do, so this tile needs the code of SPDpage.

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage battlenet
```

The configuration is then the one from **In SPDpage**.
