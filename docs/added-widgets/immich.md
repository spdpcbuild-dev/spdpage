**English** | [Polski](immich.pl.md) · [All added widgets](README.md)

# Immich

![Immich](images/immich.webp)

Photos taken on this day in earlier years, with the year on each. On a day without any, random photos and films. The gallery fills the free space of the tile by itself.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/immich/): the address, the key and the numbers stay the same.

## What it shows

| Part               | What it shows                                                       |
| ------------------ | ------------------------------------------------------------------- |
| Numbers (`fields`) | `users`, `photos`, `videos`, `storage`                              |
| On this day        | photos from earlier years, one of each year first                   |
| Random photos      | photos and films, on a day without memories; a film has a play mark |

## In SPDpage

1. Sign in to Immich as an administrator, open **Account Settings > API Keys** and create a key. Give it all permissions, or only these: `server.statistics` for the numbers, `memory.read`, `asset.read` and `asset.view` for the photos.
2. Set **Widget** to **Immich**, enter the address and the key, and set `version` to `2` (Immich 1.118 and newer).
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Immich:
        widget:
          type: immich
          url: http://192.168.1.10:2283
          key: YOUR_KEY
          version: 2
          extended: true
          showCount: 12 # optional, at most 30
```

**How many photos and videos to show at once** in the form (`showCount`) sets how many the tile shows. Left empty, the tile shows as many as fit.

**Remember:** the photos belong to the owner of the key and are seen by everybody who opens the page.

## In the original Homepage

The numbers come from the [Immich widget](https://gethomepage.dev/widgets/services/immich/) of Homepage: the same configuration without `extended`. Homepage has no widget that shows pictures from an address with a key, so the photos need the code of SPDpage.

```yaml
- Media:
    - Immich:
        icon: immich.png
        href: http://192.168.1.10:2283
        widget:
          type: immich
          url: http://192.168.1.10:2283
          key: YOUR_KEY
          version: 2
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
