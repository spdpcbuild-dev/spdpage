**English** | [Polski](README.pl.md)

<img src="public/spdpage/logo.svg" width="96" alt="">

# SPDpage

A self-hosted start page for your homelab: themes, editing from the browser and multi-host monitoring.

**[Project page](https://spdpcbuild-dev.github.io/spdpage/)**: try the themes, search the widgets and get a ready `compose.yaml`.

**[Recommended companion applications and complete widget catalogue by category](docs/recommended-stack.md)**. **[Visual widget catalogue](docs/widget-catalogue.md)**.

SPDpage is a **modified version of [Homepage](https://github.com/gethomepage/homepage)**, forked from release 2.11.0 on 2026-12-24. It is an independent project and is not affiliated with or endorsed by the Homepage authors. See [NOTICE.md](NOTICE.md).

> Moving from Homepage? Copy your `config` folder first. Going back is one changed line.

![SPDpage with the Nebula theme](docs/screenshots/desktop-nebula.webp)

<table>
  <tr>
    <td width="25%"><img src="docs/screenshots/mobile-orbit.webp" alt="Orbit"><br>Orbit</td>
    <td width="25%"><img src="docs/screenshots/mobile-services.webp" alt="Services"><br>Services</td>
    <td width="25%"><img src="docs/screenshots/mobile-settings-theme.webp" alt="Settings"><br>Settings</td>
    <td width="25%"><img src="docs/screenshots/mobile-editor-shortcut.webp" alt="Editing a shortcut"><br>Editing a shortcut</td>
  </tr>
</table>

[All screenshots](docs/screenshots.md): every theme, icon style, setting and form, on a desktop and a phone.

## What it adds

**New in stable 1.0.7 — Deploy. Discover. Done.** [Explore the feature screenshots](docs/screenshots.md#new-in-spdpage-107--nowości-w-spdpage-107).

- **Automatic discovery (1.0.7):** reads a read-only export of the active Caddy configuration, discovers existing DNS routes and adds bookmarks automatically; proposes matching widgets. SPDpage does not write Caddy configuration or create DNS records. See [Caddy discovery setup](docs/spdpage.md#caddy-discovery), including `setfacl` and a read test as the actual container user.

- **Themes** with a live preview: Nebula, Orbit, Aurora, Glass, Sahara, or the original look. A theme is a folder with colours, wallpaper and icons.
- **Theme editor:** your own colours, transparency and corners, seen on the page at once
- **Wizard** for the first start, with import of an existing Homepage
- **Bookmarks put in order** by what the links are for, with a preview first
- **On a phone** as an application, with a code to scan. See [docs/phone.md](docs/phone.md)
- **Editing in the browser:** shortcuts, options for Homepage's service widgets, sections, bookmarks, hosts and whole files, saved to the same YAML with undo
- **Hosts panel:** up to 10 machines with CPU, memory, temperature, uptime and their disks, read locally, from [Beszel](https://beszel.dev/) or from [Glances](https://github.com/nicolargo/glances). See [Monitoring several machines](#monitoring-several-machines)
- **Charts** of the last 24 hours or live for each host: processor, memory and temperature
- **Drive health (SMART)** with signs of a coming failure, from Beszel or Scrutiny
- **Notifications** through ntfy, Discord or Telegram when a host stops answering, gets hot, runs out of space or a drive starts to fail
- **Dragging** tiles and sections with a mouse or a finger
- **Forms instead of YAML** for weather (search for your town), clock, search and the page settings, with links to the pages that give API keys
- **Six languages:** English, Polish, German, Spanish, French and Italian, chosen in the settings
- **About 4900 application icons** in the image, picked automatically for a new shortcut
- **Backup** and restore as one ZIP; passwords and keys only encrypted, and only when you ask. Optional automatic backups, with how many to keep
- Bookmarks as buttons with a list above or below the hosts, or classic at the bottom of the page
- Wallpaper upload, foldable sections, layouts for phones and desktops

Existing Homepage configuration is used as it is. See [docs/spdpage.md](docs/spdpage.md).

## Install

You need Docker on a 64-bit PC or server (amd64) or a 64-bit ARM board such as a Raspberry Pi 4 or 5 (arm64).

**1.** Create a folder with a `compose.yaml`:

```yaml
services:
  spdpage:
    image: ghcr.io/spdpcbuild-dev/spdpage:latest
    container_name: spdpage
    restart: unless-stopped
    ports:
      - 2233:3000
    environment:
      SPDPAGE_ALLOWED_HOSTS: 192.168.1.10:2233 # the address you type in the browser
    volumes:
      - ./config:/app/config
      # - ./icons:/app/public/icons # your own icons
      # - /mnt/data:/mnt/data:ro # a disk to show in the hosts panel
      # - /var/run/docker.sock:/var/run/docker.sock:ro # status of containers, see docs/configs/docker.md
```

The page opens on port **2233**. To use another one, change the number before the colon in `ports`; the 3000 after it stays.

`SPDPAGE_ALLOWED_HOSTS` must hold every address you open the page with, with the port, separated by commas: `192.168.1.10:2233,home.example.com`. Otherwise the page answers "Host validation failed". Every variable of Homepage works with both beginnings, `SPDPAGE_` and `HOMEPAGE_`, so an older compose file needs no change. Up to version 0.9.9 only `HOMEPAGE_` works.

**2.** Start it:

```bash
docker compose up -d
```

In Portainer: **Stacks > Add stack**, paste the file, use full paths instead of `./config` and `./icons`, then **Deploy the stack**.

**3.** Open `http://192.168.1.10:2233`. At the bottom of the page, the pencil opens the editor and the gear opens the look and the language. The first change asks you to **choose an edit password**. Read the one-time setup code locally on the server with `docker exec spdpage cat /app/config/spdpage/setup-code` (use your container name), then enter the code and your chosen password in the first-use wizard. The code is not returned by the web API, is removed after setup, and is not needed for existing edit passwords or Homepage login.

Without Compose:

```bash
docker pull ghcr.io/spdpcbuild-dev/spdpage:latest
docker run -d --name spdpage --restart unless-stopped -p 2233:3000 \
  -e SPDPAGE_ALLOWED_HOSTS=192.168.1.10:2233 \
  -v /path/to/config:/app/config \
  ghcr.io/spdpcbuild-dev/spdpage:latest
```

### Moving from Homepage

Copy your `config` folder, then change only the `image` line of your compose file to `ghcr.io/spdpcbuild-dev/spdpage:latest`. Your port stays as it is. To go back, change the line again.

### Update

```bash
docker compose pull && docker compose up -d
```

In Portainer: **Stacks**, your stack, **Editor**, **Update the stack** with **Re-pull image** switched on.

`latest` is the newest version. To stay on one, use its number, such as `ghcr.io/spdpcbuild-dev/spdpage:1.0.7`.

**"No such image"** means that Docker was told not to download: remove `pull_policy: never` from the compose file, or change it to `pull_policy: always`. It is only right for an image you build yourself.

### Configuration

Everything can be set in the browser, but the files in `config` can also be written by hand. SPDpage creates missing ones by itself.

```yaml
# settings.yaml
title: My homelab
language: en
```

```yaml
# services.yaml
- Media:
    - Jellyfin:
        icon: jellyfin.png
        href: http://192.168.1.10:8096
        description: Films and series
        widget:
          type: jellyfin
          url: http://192.168.1.10:8096
          key: YOUR_API_KEY
```

```yaml
# bookmarks.yaml
- Development:
    - GitHub:
        - icon: github.png
          href: https://github.com/
```

```yaml
# widgets.yaml
- search:
    provider: duckduckgo
    target: _blank
- openmeteo:
    label: London
    latitude: 51.51
    longitude: -0.13
    units: metric
```

```yaml
# hosts.yaml
- Server:
    type: local
    disks:
      - /
      - path: /mnt/data
        name: Films
- Mini PC:
    type: beszel
    url: http://192.168.1.10:8090
    username: me@example.com
    password: YOUR_PASSWORD
    system: minipc
```

All options: [docs/spdpage.md](docs/spdpage.md) for what SPDpage adds, the [Homepage documentation](https://gethomepage.dev/configs/) for the rest.

## Added widgets and integrations

SPDpage has all widgets of [Homepage](https://gethomepage.dev/widgets/) and adds its own: for game platforms, media and photos, the network, servers, containers and backups.

**➜ [See all added widgets and integrations](docs/added-widgets/README.md)**, with pictures, step-by-step instructions and examples of configuration.

|                                                                                                         |                                                                                                |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [<img src="docs/added-widgets/images/portainer.webp" alt="Portainer">](docs/added-widgets/portainer.md) | [<img src="docs/added-widgets/images/dozzle.webp" alt="Dozzle">](docs/added-widgets/dozzle.md) |
| [<img src="docs/added-widgets/images/steam.webp" alt="Steam">](docs/added-widgets/steam.md)             | [<img src="docs/added-widgets/images/plex.webp" alt="Plex">](docs/added-widgets/plex.md)       |

## Monitoring several machines

Everything is set in the browser: **Edit > Hosts and disks > Add host**. SPDpage only reads the data; it installs nothing on the other machines.

| Source           | For                                         | You enter                                                    |
| ---------------- | ------------------------------------------- | ------------------------------------------------------------ |
| **This machine** | the machine SPDpage runs on                 | paths of disks mounted into the container                    |
| **Beszel**       | machines a Beszel hub already watches       | address of the hub, login, password, the system's name       |
| **Glances**      | any machine with Glances in web server mode | address with port 61208, and a login if Glances asks for one |

Shown for each host, as far as the source reports it:

- CPU use and load, free and total memory, temperature with your own warning level, uptime
- every disk with used and total space and a warning level, under headings of your choice such as `[Archive]`
- when a host does not answer, the reason: wrong login, wrong address, unknown system name or a stopped agent

A host can always be visible or wait under the **Other hosts** button.

### Disks of a machine watched by Beszel

The Beszel agent reports only the system disk until you add the others to it. With the agent in Docker, mount a folder of each disk; the name after the double underscore is the one shown:

```yaml
volumes:
  - /mnt/disk1/.beszel:/extra-filesystems/sdb1__Films:ro
```

With the agent as a system service, set `EXTRA_FILESYSTEMS=/mnt/disk1__Films`. Then leave **Disks** empty in SPDpage to see all of them, or list the ones you want by these names. The host form has these lines ready to copy. More in the [Beszel documentation](https://beszel.dev/guide/additional-disks).

### Disks of a machine with Glances

If Glances runs in Docker, mount the machine's file system into it (`-v /:/rootfs:ro`); its disks then appear as `/rootfs/...`. The full command is in [docs/spdpage.md](docs/spdpage.md#add-a-second-host). Do not open the Glances port to the internet.

## Planned

- first-run wizard with an example, applications found through Portainer

The [Homepage documentation](https://gethomepage.dev/) covers everything SPDpage takes over unchanged.

## Run from source

```bash
pnpm install
mkdir -p config
pnpm dev
```

Open http://localhost:3000.

## Build it yourself from the `latest` branch

The `latest` branch always holds the newest released version; `dev` is where work goes on. To build the image yourself instead of downloading it:

```bash
git clone --depth 1 -b latest https://github.com/spdpcbuild-dev/spdpage.git
cd spdpage
docker build -t spdpage:local .
```

Then put `image: spdpage:local` in the `compose.yaml` from [Install](#install) and run `docker compose up -d`. To update:

```bash
git pull
docker build -t spdpage:local .
```

and run `docker compose up -d` again in the folder with `compose.yaml`.

Do not expose the dashboard to the internet without a reverse proxy with authentication, or a VPN.

## Support

SPDpage is built after hours by one person. If it is useful to you, you can [buy me a coffee](https://buymeacoffee.com/spdpc) ☕. To support the project it is based on, see [Homepage](https://github.com/gethomepage/homepage).

## Licence

[GPL-3.0](LICENSE), the same as Homepage.
