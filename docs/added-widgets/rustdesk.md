**English** | [Polski](rustdesk.pl.md) · [All added widgets](README.md)

# RustDesk

![RustDesk](images/rustdesk.webp)

Which computers are online on your own [RustDesk](https://rustdesk.com) server. A click opens RustDesk with that computer. It works with the free server too, without an account or a key: the tile asks the same question as the RustDesk app does for its list.

## In SPDpage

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

## In the original Homepage

RustDesk speaks a protocol of its own, not HTTP, so the state from the server needs the code of SPDpage (see below). What works without it: a shortcut that opens RustDesk with a computer, and a dot that says whether the computer answers a ping in your network.

```yaml
- Computers:
    - Office PC:
        icon: rustdesk.png
        href: rustdesk://123456789
        ping: 192.168.1.20
    - Laptop:
        icon: rustdesk.png
        href: rustdesk://987654321
        ping: 192.168.1.21
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage rustdesk
```

The configuration is then the one from **In SPDpage**.
