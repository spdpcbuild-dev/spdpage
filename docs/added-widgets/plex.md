**English** | [Polski](plex.pl.md) · [All added widgets](README.md)

# Plex

![Plex](images/plex.webp)

What is playing with the poster, the person, the device, the progress and the time left, and whether Plex is transcoding; below, titles added lately.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/plex/): the address, the key and the numbers stay the same.

## What it shows

| Part                                 | What it shows                                                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`)                   | `streams`, `albums`, `movies`, `tv`                                                                               |
| Now playing                          | poster, title, episode, person, device, pause, transcoding, progress and minutes left; refreshed every 15 seconds |
| Recently added films, series, albums | titles with posters or covers and the time they were added; a series is one row with its newest episode           |

## In SPDpage

1. In Plex Web open any title, choose **Get Info > View XML**. The address of the page that opens ends with `X-Plex-Token=`; what follows is the key.
2. In the form of the shortcut set **Widget** to **Plex**, enter the address of the server, for example `http://192.168.1.10:32400`, and the key.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Plex:
        widget:
          type: plex
          url: http://192.168.1.10:32400
          key: YOUR_TOKEN
          extended: true
          showMovies: 4 # optional: films, series and albums added lately; 0 switches a list off, at most 10
          showSeries: 2
          showAlbums: 0
```

**Recently added: how many to show** in the form has its own number for films (`showMovies`), series (`showSeries`) and albums (`showAlbums`): **Automatically**, **None**, or 2 to 10. Automatically shows two rows of each kind, and more when the tile has room.

## In the original Homepage

The numbers come from the [Plex widget](https://gethomepage.dev/widgets/services/plex/) of Homepage. What is playing is shown by its [Tautulli widget](https://gethomepage.dev/widgets/services/tautulli/), if you have Tautulli. Titles added lately can be read with `customapi`; posters need the code of SPDpage.

```yaml
- Media:
    - Plex:
        icon: plex.png
        href: http://192.168.1.10:32400/web
        widgets:
          - type: plex
            url: http://192.168.1.10:32400
            key: YOUR_TOKEN
          - type: tautulli
            url: http://192.168.1.10:8181
            key: YOUR_TAUTULLI_KEY
            enableUser: true
          - type: customapi # added lately
            url: http://192.168.1.10:32400/library/recentlyAdded?X-Plex-Container-Start=0&X-Plex-Container-Size=5
            headers:
              X-Plex-Token: YOUR_TOKEN
              Accept: application/json
            refreshInterval: 600000
            display: dynamic-list
            mappings:
              items: MediaContainer.Metadata
              name: title
              label: addedAt
              scale: 1000
              format: relativeDate
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
