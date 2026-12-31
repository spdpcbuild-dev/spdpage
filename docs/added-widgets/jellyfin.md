**English** | [Polski](jellyfin.pl.md) · [All added widgets](README.md)

# Jellyfin / Emby

![Jellyfin / Emby](images/jellyfin.webp)

The same for Jellyfin and Emby. The usual list of what is playing is then switched off, so nothing is shown twice.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/jellyfin/): the address, the key and the numbers stay the same.

## What it shows

| Part               | What it shows                                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`) | `movies`, `series`, `episodes`, `songs`                                                                           |
| Now playing        | poster, title, episode, person, device, pause, transcoding, progress and minutes left; refreshed every 15 seconds |
| Recently added     | films and episodes with posters and the time they were added; six, or as many as you set                          |

## In SPDpage

1. In Jellyfin open **Dashboard > API Keys** and add a key; in Emby **Settings > API Keys**.
2. Set **Widget** to **Jellyfin** or **Emby**, enter the address and the key. For Jellyfin 10.12 and newer set `version` to `2`.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Jellyfin:
        widget:
          type: jellyfin
          url: http://192.168.1.10:8096
          key: YOUR_KEY
          version: 2 # Jellyfin 10.12 and newer
          extended: true
          showCount: 8 # optional, 6 at first, at most 10
```

**How many recently added to show** in the form (`showCount`) sets how many titles stand under Recently added, films and series together. Automatically shows six, and more when the tile has room.

## In the original Homepage

The numbers and what is playing come from the [Jellyfin](https://gethomepage.dev/widgets/services/jellyfin/) and [Emby](https://gethomepage.dev/widgets/services/emby/) widgets of Homepage. Titles added lately can be read with `customapi`; posters need the code of SPDpage.

```yaml
- Media:
    - Jellyfin:
        icon: jellyfin.png
        href: http://192.168.1.10:8096
        widgets:
          - type: jellyfin
            url: http://192.168.1.10:8096
            key: YOUR_KEY
            version: 2 # Jellyfin 10.12 and newer
            enableBlocks: true
            enableNowPlaying: true
            enableUser: true
          - type: customapi # added lately
            url: http://192.168.1.10:8096/Items?SortBy=DateCreated&SortOrder=Descending&Recursive=true&IncludeItemTypes=Movie,Episode&Fields=DateCreated&Limit=5
            headers:
              Authorization: MediaBrowser Token="YOUR_KEY"
            refreshInterval: 600000
            display: dynamic-list
            mappings:
              items: Items
              name: Name
              label: DateCreated
              format: relativeDate
```

In Emby the address begins with `/emby/Items`, and the header is `X-Emby-Token: YOUR_KEY`.

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
