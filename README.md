<img src="public/spdpage/logo.svg" width="96" alt="">

# SPDpage

A self-hosted start page for your homelab: themes, editing from the browser and multi-host monitoring.

SPDpage is a **modified version of [Homepage](https://github.com/gethomepage/homepage)**, forked from release 2.11.0 on 2026-12-24. It is an independent project and is not affiliated with or endorsed by the Homepage authors. See [NOTICE.md](NOTICE.md).

> **Status: early development.** Keep your Homepage container until 1.0.

## What it adds

- **Themes** switched with one click: Nebula, Orbit, Glass, or the original look. A theme is a folder with colours, wallpaper and icons.
- **Editing in the browser:** shortcuts, options for Homepage's service widgets, sections, bookmarks, hosts and whole files, saved to the same YAML with undo
- **Hosts panel:** CPU, load, memory, temperature, uptime and every disk's used and total space, for several machines, from the machine itself, Glances or Beszel
- **Backup** and restore as one ZIP; passwords and keys only encrypted, and only when you ask
- Wallpaper upload, foldable sections, bookmarks in menus, layouts for phones and desktops

Existing Homepage configuration is used as it is. See [docs/spdpage.md](docs/spdpage.md).

## Planned for 1.0

- NetMap and MikroTik Manager widgets
- A Docker image for amd64 and arm64

The [Homepage documentation](https://gethomepage.dev/) covers everything SPDpage takes over unchanged.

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

## Support

SPDpage is built after hours by one person. If it is useful to you, you can [buy me a coffee](https://buymeacoffee.com/spdpc) ☕. To support the project it is based on, see [Homepage](https://github.com/gethomepage/homepage).

## Licence

[GPL-3.0](LICENSE), the same as Homepage. Parts of SPDpage are written with the help of AI tools.
