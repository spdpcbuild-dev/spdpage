**English** | [Polski](nintendo.pl.md) · [All added widgets](README.md)

# Nintendo Switch

![Nintendo Switch](images/nintendo.webp)

What is played on a Nintendo Switch now, the time spent in that game and when it was played first. Nintendo has no public API, so the tile asks a presence server of [nxapi](https://github.com/samuelthomas2774/nxapi), an open source project, and only reads.

## In SPDpage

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

## In the original Homepage

With the `customapi` widget. While nobody plays, the last two show dashes.

```yaml
- Games:
    - Nintendo Switch:
        icon: nintendo-switch.png
        widget:
          type: customapi
          url: https://nxapi-presence.fancy.org.uk/api/presence/0123456789abcdef
          refreshInterval: 60000
          mappings:
            - field: friend.name
              label: Player
            - field: friend.presence.state
              label: Status
              remap:
                - value: PLAYING
                  to: Playing
                - value: ONLINE
                  to: Online
                - any: true
                  to: Offline
            - field: friend.presence.game.name
              label: Game
            - field: friend.presence.game.totalPlayTime
              label: Time in this game
              scale: 60
              format: duration
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage nintendo
```

The configuration is then the one from **In SPDpage**.
