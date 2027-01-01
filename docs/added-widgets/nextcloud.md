**English** | [Polski](nextcloud.pl.md) · [All added widgets](README.md)

# Nextcloud

![Nextcloud](images/nextcloud.webp)

What is coming in the calendar and the latest changes in files, under the numbers of the server.

This is the extended look of a [widget of Homepage](https://gethomepage.dev/widgets/services/nextcloud/): the address, the way of signing in and the numbers stay the same.

## What it shows

| Part               | What it shows                                                                                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Numbers (`fields`) | `freespace`, `activeusers`, `numfiles`, `numshares`                                                                                                                     |
| More numbers       | `cpuload`, `memoryusage`, `users`, `activenow` (last 5 minutes), `sharelinks`, `openlinks` (public links without a password), `dbsize`; they show only when switched on |
| Updates            | `newversion` (the version, and a newer one beside it), `appupdates` (applications to update); read once an hour, only when switched on                                  |
| Coming up          | up to three nearest events of the calendar, Nextcloud 30 and newer                                                                                                      |
| Latest changes     | who added, changed or deleted which file, from the Activity application                                                                                                 |

## In SPDpage

1. In Nextcloud open **Personal settings > Security** and create an app password.
2. Set **Widget** to **Nextcloud**, enter the address, the user name and the app password.
3. The numbers need the account of an administrator. If yours is not one, enter the token from **Administration settings > System** as the key too: it opens the numbers, and the account the lists.
4. Set **Look of the tile** to **Extended: lists and pictures**.

```yaml
- Cloud:
    - Nextcloud:
        widget:
          type: nextcloud
          url: https://cloud.example.com
          username: YOUR_USER
          password: YOUR_APP_PASSWORD
          key: YOUR_TOKEN # optional, for the numbers
          extended: true
```

With the token alone you get only the numbers and the updates.

**Remember:** the events and names of files belong to the account in the tile and are seen by everybody who opens the page.

## In the original Homepage

The numbers `cpuload`, `memoryusage`, `freespace`, `activeusers`, `numfiles` and `numshares` come from the [Nextcloud widget](https://gethomepage.dev/widgets/services/nextcloud/) of Homepage: the same configuration without `extended`. The other numbers and the lists need the code of SPDpage.

**The lists** work in the original Homepage and its forks too, once their code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage extended
```
