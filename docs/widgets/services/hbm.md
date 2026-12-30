---
title: HBM
description: HBM (HomeLab Backup Manager) Widget Configuration
---

_Added in SPDpage; not part of Homepage._

Learn more about [HBM](https://github.com/spdpcbuild-dev/hbm).

Generate an API key in HBM under Settings > Homepage. It is shown once and only allows reading these numbers.

Allowed fields: `["passed", "warning", "failed", "alarms", "hosts", "queued", "schedules"]`. The first four are shown until you choose others. Backups are counted over the number of days set for the HBM dashboard.

```yaml
widget:
  type: hbm
  url: https://hbm.host.or.ip
  key: yourapikey
```
