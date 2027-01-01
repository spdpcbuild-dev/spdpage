**English** | [Polski](seerr.pl.md) · [All added widgets](README.md)

# Seerr

![Seerr](images/seerr.webp)

Requests that wait for approval and the latest ones, with the poster, who asked and what became of them.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/seerr/): the address, the key and the numbers stay the same. It appears in SPDpage 1.0.8.

## What it shows

| Part                 | What it shows                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`)   | `pending`, `approved`, `available`, `completed`, `processing`, `issues`                                                                       |
| Waiting for approval | up to six requests: poster, title, year, seasons, who asked and when                                                                          |
| Latest requests      | up to six with their state: in progress, partly available, available, declined or failed. Refreshed every minute                              |
| Status mark          | none while the data comes; it appears when the key is refused or the application does not answer; press it to see the age of the last reading |

## In SPDpage

1. In Seerr open **Settings > General** and copy the **API Key**.
2. In the form of the shortcut set **Widget** to **Seerr**, enter the address, for example `http://192.168.1.10:5055`, and the key.
3. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - Seerr:
        widget:
          type: seerr
          url: http://192.168.1.10:5055
          key: YOUR_KEY
          extended: true
```

**Good to know:** `type: overseerr` and `type: jellyseerr` work the same way. Posters come from Seerr when **Enable Image Caching** is on there, otherwise the server of SPDpage takes them from TMDB, as Seerr does. The tile only reads: requests are approved in Seerr.

## In the original Homepage

The numbers come from the [Seerr widget](https://gethomepage.dev/widgets/services/seerr/) of Homepage: use the same configuration without `extended`. Titles and posters need the code of SPDpage, because Seerr gives only their numbers in the list of requests.

```yaml
- Media:
    - Seerr:
        widget:
          type: seerr
          url: http://192.168.1.10:5055
          key: YOUR_KEY
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```

The configuration is then the one from **In SPDpage**.

The editor also exposes all six selectable values for existing `overseerr` and `jellyseerr` aliases, without changing credentials or the saved type.
