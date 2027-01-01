**English** | [Polski](photoprism.pl.md) · [All added widgets](README.md)

# PhotoPrism

![PhotoPrism](images/photoprism.webp)

Photos taken on this day in earlier years, with the year on each. On a day without any, random photos and films. The gallery fills the free space of the tile by itself.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/photoprism/): the address, the account and the numbers stay the same.

## What it shows

| Part               | What it shows                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Numbers (`fields`) | `albums`, `photos`, `videos`, `people`                                                                       |
| More numbers       | `favorites`, `review`, `places`, `countries`, `live`, `folders`, `archived`; they show only when switched on |
| On this day        | photos from earlier years, one of each year first                                                            |
| Random photos      | photos and films, on a day without memories; a film has a play mark                                          |

Private photos, those in the archive and those that wait for a review are never shown.

## In SPDpage

1. Set **Widget** to **PhotoPrism**, enter the address, the user name and the password. In place of both you can enter an app password as the key.
2. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Media:
    - PhotoPrism:
        widget:
          type: photoprism
          url: http://192.168.1.10:2342
          username: admin
          password: YOUR_PASSWORD
          extended: true
          showCount: 8 # optional, at most 10
```

**How many photos and videos to show at once** in the form (`showCount`) sets how many the tile shows. **Automatically** shows as many as fit.

**Remember:** the photos are seen by everybody who opens the page.

## In the original Homepage

The numbers `albums`, `photos`, `videos` and `people` come from the [PhotoPrism widget](https://gethomepage.dev/widgets/services/photoprism/) of Homepage: the same configuration without `extended`. The other numbers and the photos need the code of SPDpage.

**The photos** work in the original Homepage and its forks too, once their code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```
