**English** | [Polski](integrations.pl.md)

# Added integrations (widgets)

What SPDpage connects to beyond the widgets of Homepage. Homepage's own widgets are described in its [documentation](https://gethomepage.dev/widgets/).

| Integration                         | Where it shows      | What it gives                                               | Needs                       |
| ----------------------------------- | ------------------- | ----------------------------------------------------------- | --------------------------- |
| [NetMap](#netmap)                   | tile of a service   | devices in the network: all, online, offline; response time | API key                     |
| [Beszel hosts](#beszel-hosts)       | hosts panel         | processor, memory, temperature, uptime, every disk          | login and password          |
| [Glances hosts](#glances-hosts)     | hosts panel         | the same                                                    | address, and a login if set |
| [Weather by town](#weather-by-town) | row under the title | weather for a town found by name                            | nothing                     |

## Service widgets

### NetMap

[NetMap](https://github.com/xoriin/NetMap) keeps a map and an inventory of the network and checks which devices answer. SPDpage needs a NetMap version with API keys (checked against the source of 1.8.3).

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

## Hosts panel

Both are set under **Edit > Hosts and disks > Add host**. There can be up to 10 hosts, each always visible or under the **Other hosts** button. When a host does not answer, the page says why.

### Beszel hosts

For machines that a [Beszel](https://beszel.dev/) hub already watches. Nothing has to be installed.

1. **Source of data:** Beszel. **Address:** the Beszel page, such as `http://192.168.1.10:8090`.
2. **User name** and **Password** of a Beszel account. An account that only signs in through GitHub or Google has no password, so create an ordinary one and share the system with it.
3. **System name in Beszel**, exactly as Beszel shows it.
4. **Disks:** leave empty to see all.

```yaml
# hosts.yaml
- Mini PC:
    type: beszel
    url: http://192.168.1.10:8090
    username: me@example.com
    password: YOUR_PASSWORD
    system: minipc
    disks: # optional, by the names Beszel shows
      - /
      - path: Films
        group: USB disks
```

The Beszel agent reports only the system disk until the others are added to it. In Docker, mount a folder of each disk, with the name to show after the double underscore, then restart the agent:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Films:ro
```

As a system service, set `EXTRA_FILESYSTEMS=/mnt/disk1__Films`. More in the [Beszel documentation](https://beszel.dev/guide/additional-disks).

### Glances hosts

For any machine that runs [Glances](https://github.com/nicolargo/glances) in web server mode:

```bash
docker run -d --name glances --restart unless-stopped \
  --network host --pid host \
  -v /:/rootfs:ro \
  -e GLANCES_OPT="-w" \
  nicolargo/glances:latest
```

Then add a host with **Source of data:** Glances and the address `http://IP-OF-THE-MACHINE:61208`.

```yaml
# hosts.yaml
- Raspberry Pi:
    type: glances
    url: http://192.168.1.11:61208
    version: 4
    disks: # optional
      - path: /rootfs
        name: System
```

Glances shows system data to anyone who can reach that port, so do not open it to the internet.

## Header widgets

### Weather by town

The weather widgets come from Homepage; SPDpage adds the search for a town, so no coordinates are needed. **Edit > Header widgets > Add header widget**, choose **Weather (Open-Meteo, no key)**, type the town, press **Search**, tap the right one and save. The names come from [Open-Meteo](https://open-meteo.com/) and GeoNames, so SPDpage needs internet for the search.
