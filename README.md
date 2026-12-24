# SPDpage

A self-hosted start page for your homelab: themes, editing from the browser and multi-host monitoring.

SPDpage is a **modified version of [Homepage](https://github.com/gethomepage/homepage)**, forked from release 2.11.0 on 2026-12-24. It is an independent project and is not affiliated with or endorsed by the Homepage authors. See [NOTICE.md](NOTICE.md).

> **Status: early development.** Keep your Homepage container until 1.0.

## Works now

- Themes switched with one click (Nebula, Orbit, Glass, or the classic look); a theme is a folder with colours, wallpaper and icons
- Wallpaper upload, glass blur, icon style and section layout set in the browser and saved for every device
- Foldable sections, bookmarks in menus, layouts for phones and desktops

Existing Homepage configuration is used as it is. See [docs/spdpage.md](docs/spdpage.md).

## Planned for 1.0

- Shortcuts, widgets, sections and hosts edited from the browser, saved to the same YAML files
- CPU, load, memory, temperature, uptime and used/total space of every disk, for several hosts
- Configuration backup and restore as one ZIP file
- NetMap and MikroTik Manager widgets

The [Homepage documentation](https://gethomepage.dev/) applies until SPDpage has its own.

## Run from source

```bash
pnpm install
mkdir -p config
pnpm dev
```

Open http://localhost:3000.

## Build the Docker image

```bash
docker build -t spdpage:dev .
docker run --name spdpage -p 3000:3000 \
  -e HOMEPAGE_ALLOWED_HOSTS=localhost:3000 \
  -v /path/to/config:/app/config spdpage:dev
```

Do not expose the dashboard to the internet without a reverse proxy with authentication, or a VPN.

## Licence

[GPL-3.0](LICENSE), the same as Homepage. Parts of SPDpage are written with the help of AI tools.
