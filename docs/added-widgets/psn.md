**English** | [Polski](psn.pl.md) · [All added widgets](README.md)

# PlayStation Network

![PlayStation Network](images/psn.webp)

PlayStation Network: who is online and what they play, trophies, PlayStation Plus and recently played games. Sony has no public API for this, so the tile asks the same addresses as Sony's phone app, [described by the community](https://andshrew.github.io/PlayStation-Trophies/). It only reads. Sony does not support such use and can change it without notice; then the tile stops until it is corrected.

## In SPDpage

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

## In the original Homepage

Sony has no public API. Its key has to be exchanged for a new one every hour, which `customapi` cannot do, so this tile needs the code of SPDpage.

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage psn
```

The configuration is then the one from **In SPDpage**.
