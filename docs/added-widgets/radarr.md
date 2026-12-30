**English** | [Polski](radarr.pl.md) · [All added widgets](README.md)

# Radarr

![Radarr](images/radarr.webp)

What is downloading, with the poster, progress and time left, and the films of the next two months.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/radarr/): the address, the key and the numbers stay the same. It appears in SPDpage 1.0.8.

## What it shows

| Part               | What it shows                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`) | `wanted`, `missing`, `queued`, `movies`                                                                                                       |
| Downloading        | up to six: poster, year, progress, time left; a red dot marks a download that needs a look. Refreshed every 15 seconds                        |
| Coming soon        | up to six films of the next 60 days with their nearest date: in cinemas, digital release or on disc                                           |
| Status mark        | none while the data comes; it appears when the key is refused or the application does not answer; press it to see the age of the last reading |

## In SPDpage

1. In Radarr open **Settings > General** and copy the **API Key**.
2. In the form of the shortcut set **Widget** to **Radarr**, enter the address, for example `http://192.168.1.10:7878`, and the key.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Radarr:
        widget:
          type: radarr
          url: http://192.168.1.10:7878
          key: YOUR_KEY
          extended: true
```

**Good to know:** the extended look replaces the plain queue list, so `enableQueue` is not needed. The tile only reads.

## In the original Homepage

The numbers come from the [Radarr widget](https://gethomepage.dev/widgets/services/radarr/) of Homepage, which can also list the queue. What is coming is shown by its [calendar](https://gethomepage.dev/widgets/services/calendar/); posters need the code of SPDpage.

```yaml
- Media:
    - Radarr:
        widget:
          type: radarr
          url: http://192.168.1.10:7878
          key: YOUR_KEY
          enableQueue: true
    - Calendar:
        widget:
          type: calendar
          view: agenda
          integrations:
            - type: radarr
              service_group: Media
              service_name: Radarr
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
