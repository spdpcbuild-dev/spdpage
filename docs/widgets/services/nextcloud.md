---
title: Nextcloud
description: Nextcloud Widget Configuration
---

Learn more about [Nextcloud](https://github.com/nextcloud).

Use username & password, or the `NC-Token` key. Information about the token can be found under **Settings** > **System**. If both are provided, NC-Token will be used for the numbers, and the account for the files and the calendar of the extended look: use an app password there.

Allowed fields: `["cpuload", "memoryusage", "freespace", "activeusers", "numfiles", "numshares", "users", "activenow", "sharelinks", "openlinks", "dbsize", "newversion", "appupdates"]`. Without `fields` the tile shows `freespace`, `activeusers`, `numfiles` and `numshares`.

Note "cpuload" and "memoryusage" were deprecated in v0.6.18.

```yaml
widget:
  type: nextcloud
  url: https://nextcloud.host.or.ip:port
  key: token
```

```yaml
widget:
  type: nextcloud
  url: https://nextcloud.host.or.ip:port
  username: username
  password: password
```
