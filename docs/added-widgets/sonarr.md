**English** | [Polski](sonarr.pl.md) · [All added widgets](README.md)

# Sonarr

![Sonarr](images/sonarr.webp)

What is downloading, with the poster, episode, progress and time left, and the episodes of the next two weeks.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/sonarr/): the address, the key and the numbers stay the same. It appears in SPDpage 1.0.8.

## What it shows

| Part               | What it shows                                                                                                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`) | `wanted`, `missing`, `queued`, `series`                                                                                                                                                       |
| Downloading        | up to six: poster, episode, progress, time left; a whole season is one row. A red dot marks a download that needs a look, for example a blocked import. Refreshed every 15 seconds |
| Coming soon        | up to six episodes of the next 14 days with the day and hour, and whether they are already downloaded                                                                              |
| Status mark        | none while the data comes; it appears when the key is refused or the application does not answer; press it to see the age of the last reading                                      |

Enable **Missing** under **Values to show** to display missing episodes from monitored library statistics. Existing selections are retained; a dash means statistics are unavailable.

## In SPDpage

1. In Sonarr open **Settings > General** and copy the **API Key**.
2. In the form of the shortcut set **Widget** to **Sonarr**, enter the address, for example `http://192.168.1.10:8989`, and the key.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Sonarr:
        widget:
          type: sonarr
          url: http://192.168.1.10:8989
          key: YOUR_KEY
          extended: true
```

**Good to know:** the extended look replaces the plain queue list, so `enableQueue` is not needed. The tile only reads.

## In the original Homepage

The numbers come from the [Sonarr widget](https://gethomepage.dev/widgets/services/sonarr/) of Homepage, which can also list the queue. What is coming is shown by its [calendar](https://gethomepage.dev/widgets/services/calendar/); posters need the code of SPDpage.

```yaml
- Media:
    - Sonarr:
        widget:
          type: sonarr
          url: http://192.168.1.10:8989
          key: YOUR_KEY
          enableQueue: true
    - Calendar:
        widget:
          type: calendar
          view: agenda
          integrations:
            - type: sonarr
              service_group: Media
              service_name: Sonarr
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.
