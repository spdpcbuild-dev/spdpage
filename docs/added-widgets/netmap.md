**English** | [Polski](netmap.pl.md) · [All added widgets](README.md)

# NetMap

![NetMap](images/netmap.webp)

[NetMap](https://github.com/xoriin/NetMap) keeps a map and an inventory of the network and checks which devices answer. SPDpage needs a NetMap version with API keys (checked against the source of 1.8.3).

## In SPDpage

**1. Create a key.** In NetMap open **Profile > API keys**, create a key and copy it at once: it is shown only then. The key has the rights of its owner, so make a separate user with the **Viewer** role, which can only read.

**2. Add the widget.** In SPDpage open **Edit**, choose or add the NetMap shortcut, set **Widget** to **NetMap**, enter the address and the key, then save.

The same in `services.yaml`:

```yaml
- Network:
    - NetMap:
        icon: netmap.png
        href: http://192.168.1.10:8080
        widget:
          type: netmap
          url: http://192.168.1.10:8080
          key: nm_your_api_key
          fields: ["total", "online", "offline", "latency"] # optional
```

| Field       | Meaning                                            | By default |
| ----------- | -------------------------------------------------- | ---------- |
| `total`     | all devices in the inventory, except disabled ones | yes        |
| `online`    | devices that answer                                | yes        |
| `offline`   | devices that do not answer                         | yes        |
| `latency`   | average response time of the last hour             | yes        |
| `unhealthy` | devices in another state than NetMap expects       | no         |
| `paused`    | devices whose checks are paused                    | no         |

**If it does not work:** `url` is the address of NetMap itself, without `/api`. A key that was revoked, has expired or was copied incompletely gives an error 401: create a new one. NetMap allows 120 requests a minute for a key, which is plenty.

## In the original Homepage

The same numbers, with the `customapi` widget:

```yaml
- Network:
    - NetMap:
        icon: netmap.png
        href: http://192.168.1.10:8080
        widget:
          type: customapi
          url: http://192.168.1.10:8080/api/v1/monitoring/summary
          headers:
            X-API-Key: nm_your_api_key
          refreshInterval: 30000
          mappings:
            - field: total
              label: Devices
              format: number
            - field: online
              label: Online
              format: number
            - field: offline
              label: Offline
              format: number
            - field: avg_rtt_ms
              label: Latency
              format: float
              suffix: ms
```

**The tile from the picture** works in the original Homepage and its forks too, once its code is added. [One command](README.md#the-same-look-in-the-original-homepage-or-in-a-fork) does it:

```bash
node scripts/add-to-homepage.mjs ../homepage netmap
```

The configuration is then the one from **In SPDpage**.

## Extended view

Switch on **Extended view** to list monitored devices from the read-only `GET /api/v1/monitoring/devices` API. Choose name/ID filters (comma-separated), 1–100 rows, and individually selectable fields: status, IP, site, group, type, health, expected state, average 24-hour latency, 24-hour/7-day uptime, last check, down since, and up to ten recent returned RTT measurements. Missing readings are omitted. No checks are triggered.
