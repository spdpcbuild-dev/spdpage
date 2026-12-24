**English** | [Polski](README.pl.md)

<img src="public/spdpage/logo.svg" width="96" alt="">

# SPDpage

A self-hosted start page for your homelab: themes, editing from the browser and multi-host monitoring.

SPDpage is a **modified version of [Homepage](https://github.com/gethomepage/homepage)**, forked from release 2.11.0 on 2026-12-24. It is an independent project and is not affiliated with or endorsed by the Homepage authors. See [NOTICE.md](NOTICE.md).

> **Status: early development.** Keep your Homepage container until 1.0.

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

- **Themes** with a live preview: Nebula, Orbit, Glass, or the original look. A theme is a folder with colours, wallpaper and icons.
- **Editing in the browser:** shortcuts, options for Homepage's service widgets, sections, bookmarks, hosts and whole files, saved to the same YAML with undo
- **Hosts panel:** up to 10 machines with CPU, memory, temperature, uptime and their disks, read locally, from [Beszel](https://beszel.dev/) or from [Glances](https://github.com/nicolargo/glances). See [Monitoring several machines](#monitoring-several-machines)
- **Forms instead of YAML** for weather (search for your town), clock, search and the page settings, with links to the pages that give API keys
- **Six languages:** English, Polish, German, Spanish, French and Italian, chosen in the settings
- **About 4900 application icons** in the image, picked automatically for a new shortcut
- **Backup** and restore as one ZIP; passwords and keys only encrypted, and only when you ask
- Bookmarks as buttons with a list above or below the hosts, or classic at the bottom of the page
- Wallpaper upload, foldable sections, layouts for phones and desktops

Existing Homepage configuration is used as it is. See [docs/spdpage.md](docs/spdpage.md).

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
