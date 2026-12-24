# SPDpage

A self-hosted start page for your homelab: themes, editing from the browser and multi-host monitoring.

SPDpage is a **modified version of [Homepage](https://github.com/gethomepage/homepage)**, forked from release 2.11.0 on 2026-12-24. It is an independent project and is not affiliated with or endorsed by the Homepage authors. See [NOTICE.md](NOTICE.md).

> **Status: early development.** Only the project setup differs from Homepage so far. Do not use it in place of Homepage yet.

## Planned for 1.0

- Themes switched with one click; a theme is a folder with colours, wallpaper and icons
- Shortcuts, widgets, sections, hosts and wallpaper edited from the browser, saved to the same YAML files
- CPU, load, memory, temperature, uptime and used/total space of every disk, for several hosts
- Configuration backup and restore as one ZIP file
- NetMap and MikroTik Manager widgets
- Equal support for phones and desktops

Existing Homepage configuration files are meant to keep working. The [Homepage documentation](https://gethomepage.dev/) applies until SPDpage has its own.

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
