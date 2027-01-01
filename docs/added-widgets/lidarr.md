**English** | [Polski](lidarr.pl.md) · [All added widgets](README.md)

# Lidarr

![Lidarr](images/lidarr.webp)

What is downloading, with the cover, progress and time left, and the albums of the next two months.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/lidarr/): the address, the key and the numbers stay the same. It appears in SPDpage 1.0.8.

## What it shows

| Part               | What it shows                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`) | `wanted`, `missing`, `queued`, `artists`                                                                                                                 |
| Downloading        | up to six: cover, artist, album, progress, time left; a red dot marks a download that needs a look. Refreshed every 15 seconds                |
| Coming soon        | up to six albums of the next 60 days with the day of release                                                                                  |
| Status mark        | none while the data comes; it appears when the key is refused or the application does not answer; press it to see the age of the last reading |

Enable **Missing** under **Values to show** to display missing tracks from monitored library statistics. Existing selections are retained; a dash means statistics are unavailable.

## In SPDpage

1. In Lidarr open **Settings > General** and copy the **API Key**.
2. In the form of the shortcut set **Widget** to **Lidarr**, enter the address, for example `http://192.168.1.10:8686`, and the key.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Lidarr:
        widget:
          type: lidarr
          url: http://192.168.1.10:8686
          key: YOUR_KEY
          extended: true
```

**Good to know:** the tile only reads.

## In the original Homepage

The numbers come from the [Lidarr widget](https://gethomepage.dev/widgets/services/lidarr/) of Homepage. What is coming is shown by its [calendar](https://gethomepage.dev/widgets/services/calendar/); posters need the code of SPDpage.

```yaml
- Media:
    - Lidarr:
        widget:
          type: lidarr
          url: http://192.168.1.10:8686
          key: YOUR_KEY
    - Calendar:
        widget:
          type: calendar
          view: agenda
          integrations:
            - type: lidarr
              service_group: Media
              service_name: Lidarr
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
