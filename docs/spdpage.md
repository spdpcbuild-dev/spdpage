# SPDpage

SPDpage reads the same configuration as Homepage 2.11. To switch, change only the `image` line of your compose file. The `/app/config` folder, port 3000 and all `HOMEPAGE_*` variables stay the same. Your YAML files change only when you edit them in the browser.

## Appearance

Open **Appearance** with the gear in the footer to choose a theme, wallpaper, glass blur, icon style and section layout. **Classic** brings back the original Homepage look, including `background`, `theme` and `color` from `settings.yaml`.

Theme, wallpaper and icon style can be mixed freely. A wallpaper can be uploaded or fetched from a link; saving a new one of your own removes the previous one. In **Edit > Bookmarks**, next to the groups and links themselves, **Where links are shown** has three choices: buttons with a list above the hosts, the same buttons below the hosts, or the classic groups at the bottom of the page. The two search settings choose an icon, a short or a full field at the top, below, or both.

When you add a shortcut or bookmark, SPDpage looks for its icon by name, by the title of the page, and otherwise takes the picture the page shows in a browser tab. About 4900 application icons are part of the image, so they work without internet.

Changes are a preview until you press **Save settings**; closing the panel without saving puts the previous look back. Saving applies to every device and needs you to choose an edit password, once, in the same panel. If Homepage's own login is on (`HOMEPAGE_AUTH_ENABLED`), that login is used and no edit password is needed. To reset a forgotten password, delete `config/spdpage/edit-access.json` and choose a new one straight away: until then, anyone who can open the page can set it.

**Status marks on tiles** shows the result of a tile's status check (`ping`, `siteMonitor`, Docker) as a dot, as the response time, or not at all.

A first look can also be preset in `settings.yaml`. A choice saved in the panel wins over it.

```yaml
spdpage:
  theme: orbit # nebula, orbit, glass, classic or your own theme's folder name
  wallpaper: theme # theme, config, none or builtin:nebula, planet, eclipse, dawn
  blur: 16 # 0-40
  dim: 15 # 0-80
  icons: glass # glass, flat, color
  layout: rows # rows, columns
  bookmarks: above # above or below (the hosts, as buttons), bottom (classic)
  hosts: panel # panel, classic (keep the resources and glances widgets in the header)
```

The whole page is available in English, Polish, German, Spanish, French and Italian: choose the language at the top of the same panel. In the other languages Homepage itself is translated by its community and the texts added by SPDpage are in English.

A `greeting` widget is not repeated in the header row: the name of the page stands above it, and a greeting with another text is shown next to that name.

## Editing in the browser

**Edit** in the top bar opens the editor. Tap a tile to change it, or use the list to add, move and delete shortcuts, sections, bookmarks, hosts and header widgets. The form knows the options of Homepage's service widgets; anything else goes under **More options (YAML)**. **Configuration files** edits a whole file.

- Changes go to the same YAML files Homepage uses. Comments stay; spacing may be tidied up.
- Saved passwords and API keys are never sent to the browser. `{{HOMEPAGE_VAR_...}}` stays as it is.
- **Undo last change** steps back through the last 50 saves. Earlier versions, keys included, are kept in `config/spdpage/history/`, readable only by the container's user.
- **Page settings** covers the options of `settings.yaml`: name, language, how links open, folding sections and more.
- **Header widgets** has a form for each kind, such as weather, clock and search. For weather, type the town and pick it from the list; the names come from Open-Meteo, so SPDpage needs internet for that search. Weather from Open-Meteo needs no key. Where a key is needed, the form links to the page that gives it.
- Many service widgets show where their API key comes from.
- Services found through Docker labels or Kubernetes are not in the files, so they are edited where they are defined.

## Hosts

The panel at the top shows CPU, load, free and total memory, temperature, uptime, and used and total space of every disk. Without `hosts.yaml` it uses the `resources` and `glances` entries from `widgets.yaml`.

### Up to 10 hosts

Each host is either always visible or waits under the **Other hosts** button: **Edit > Hosts and disks**, open a host and choose **On the page**. In `hosts.yaml` this is `folded: true`.

### Add a second host

**With Beszel**, if it already watches the machine, nothing has to be installed:

1. In SPDpage open **Edit > Hosts and disks**. If it offers **Change these hosts**, press that first.
2. Press **Add host** and choose **Beszel**.
3. Enter the address of the Beszel hub, your Beszel login and password, and the system's name as Beszel shows it.
4. Leave **Disks** empty to see all disks Beszel knows, then save. A disk missing here has to be added to the Beszel agent first: **A disk is missing?** in the same form has the lines to copy.

If a host does not answer, its panel says why. An account that only signs in to Beszel through GitHub or Google has no password, so SPDpage cannot use it: create a user with a password in Beszel and share the system with it.

**With Glances**, run it on the second machine:

```bash
docker run -d --name glances --restart unless-stopped \
  --network host --pid host \
  -v /:/rootfs:ro \
  -e GLANCES_OPT="-w" \
  nicolargo/glances:latest
```

Then add a host of type **Glances** with the address `http://IP-OF-THE-MACHINE:61208`. Leave **Disks** empty at first. When the disks show, list only those you want, one per line, with a name if you like, such as `/rootfs/mnt/usb = Backup`. Glances shows system data to anyone who can reach that port, so do not open it to the internet.

The same in `hosts.yaml`:

```yaml
- NAS:
    type: local
    disks:
      - /
      - path: /mnt/data
        name: Films
- Mini PC:
    type: beszel # or glances
    url: http://192.168.1.10:8090
    username: me@example.com
    password: "{{HOMEPAGE_VAR_BESZEL}}"
    system: minipc
    warnTemperature: 80 # default 90
    warnDisk: 90 # default 85
```

## Backup

**Edit > Backup** makes one ZIP with the YAML files, `custom.css`, `custom.js`, themes, wallpapers, and your own files from `/app/public/icons` and `/app/public/images`. Passwords and API keys are left out unless you tick them; then they are encrypted (AES-256-GCM) with the password you choose. Restoring shows what will change first and can be undone. A key missing from the backup is kept from the current setup where the same entry exists.

## Your own theme

Create `config/themes/my-theme/` with:

- `theme.css`: the colours. Copy `public/spdpage/themes/nebula/theme.css` and change the values.
- `theme.json`: `{ "name": "My theme", "mode": "dark", "wallpaper": "background.webp" }`. `mode` is `dark` or `light`. `wallpaper` is a file in the same folder or a built-in name such as `planet`.
- `icons/` (optional): one-colour SVG files named after the application, such as `plex.svg`.

The theme appears in the panel after a page reload.

## Files SPDpage writes

Everything is kept in `config/spdpage/`: `appearance.json`, `edit-access.json` (a password hash), `wallpapers/` and `history/`. The editor also writes the YAML files, `custom.css` and `custom.js`.
