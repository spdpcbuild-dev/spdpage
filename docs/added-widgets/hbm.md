**English** | [Polski](hbm.pl.md) · [All added widgets](README.md)

# HBM

![HBM](images/hbm.webp)

[HBM](https://github.com/spdpcbuild-dev/hbm) (HomeLab Backup Manager) runs and watches Borg backups of several machines.

## In SPDpage

**1. Create the key.** In HBM open **Settings > Homepage**, generate a key and copy it at once: it is shown only then. It only allows reading the numbers below, without names of machines or files.

**2. Add the widget.** In SPDpage open **Edit**, pick or add the shortcut to HBM, choose **HBM** under **Widget**, enter the address and the key, save.

```yaml
- Backup:
    - HBM:
        icon: https://hbm.example.com/icons/hbm.png
        href: https://hbm.example.com
        widget:
          type: hbm
          url: https://hbm.example.com
          key: your_api_key
          fields: ["passed", "warning", "failed", "alarms"] # optional
```

Shown by default: `passed`, `warning` and `failed` backups over the number of days set for the HBM dashboard, and `alarms`. Also available: `hosts`, `queued` and `schedules`.

**When it does not work:** `url` is the address of HBM itself, without `/api`. Error 401 means a wrong or revoked key: generate a new one.

## Optional observed metric history

Standard view is the default. In the editor, choose extended view and switch any of seven charts independently: successful, warning, failed, alarms, hosts, queued and schedules. The compact fields remain independent and the 4+3 layout stays unchanged when all seven compact counters are selected.

```yaml
extended: true
metricHistory: hbm.passed,hbm.failed,hbm.queued
```

Charts use only the existing `/api/widget/homepage` response and value changes observed during the open browser session. They perform no extra API requests, retrieve no per-job history, host names or file names, and cannot start backups or restores. Missing counters from an older HBM remain unavailable; a reported zero is a valid observation. Backup outcomes are aggregate counters over the number of days configured in HBM, not individual job history. Reloading the page or switching off a chart ends its session history. See [observed metric history](../metric-history.md).

## In the original Homepage

The same four numbers, with the `customapi` widget:

```yaml
- Backups:
    - HBM:
        href: https://hbm.example.com
        widget:
          type: customapi
          url: https://hbm.example.com/api/widget/homepage
          headers:
            X-API-Key: YOUR_API_KEY
          refreshInterval: 60000
          mappings:
            - field: passed
              label: Successful
            - field: warning
              label: Warnings
            - field: failed
              label: Failed
            - field: alarms
              label: Alarms
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage hbm
```

The configuration is then the one from **In SPDpage**.

With all seven values selected in standard view, four equally sized backup-result tiles sit above three equally sized infrastructure tiles on desktop and phone. Long labels wrap within their existing cell, never changing the order or width of neighboring counters. A genuinely narrow card falls back to balanced smaller rows. This shared standard-view layout also applies to the other compact widget counters; extended lists and charts remain unchanged.

The restricted key exposes only these seven aggregates; it does not offer a per-job history or datastore API. See [backup extended-view support](backup-details.md) for other backup applications.
