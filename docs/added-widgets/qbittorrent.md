**English** | [Polski](qbittorrent.pl.md) · [All added widgets](README.md)

# qBittorrent

![qBittorrent](images/qbittorrent.webp)

Up to six downloads with a progress bar, size, speed and time left, then those that wait; below, the three finished last.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/qbittorrent/): the address, the key and the numbers stay the same.

## What it shows

| Part               | What it shows                                                                       |
| ------------------ | ----------------------------------------------------------------------------------- |
| Numbers (`fields`) | `leech`, `download`, `seed`, `upload`                                               |
| Downloading        | up to six: fetched and whole size, speed, time left, progress; then those that wait |
| Finished lately    | three, with the time and the size                                                   |

## In SPDpage

1. In qBittorrent open **Options > Web UI** and check the user name and password.
2. Set **Widget** to **qBittorrent** and enter the address of the Web UI, the user name and the password.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - qBittorrent:
        widget:
          type: qbittorrent
          url: http://192.168.1.10:8080
          username: name
          password: password
          extended: true
          downloadsBy: progress # optional, speed at first
```

**Order of downloads, highest first** in the form (`downloadsBy`) puts the fastest downloads first (`speed`) or the most complete ones (`progress`). Both go from the highest to the lowest.

## In the original Homepage

The [qBittorrent widget](https://gethomepage.dev/widgets/services/qbittorrent/) of Homepage has a list of downloads of its own:

```yaml
- Media:
    - qBittorrent:
        icon: qbittorrent.png
        href: http://192.168.1.10:8080
        widget:
          type: qbittorrent
          url: http://192.168.1.10:8080
          username: name
          password: password
          enableLeechProgress: true
          enableLeechSize: true
```

The size already fetched, those that wait and those finished lately need the code of SPDpage.

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.

With all five values selected, a narrow tile shows Leech, Complete and Seed in three equal columns, then Download and Upload in two equal columns.
