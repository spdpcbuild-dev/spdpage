**English** | [Polski](spdpage.pl.md)

# SPDpage manual

SPDpage reads the same configuration as Homepage 2.11. To switch, change only the `image` line of your compose file. The `/app/config` folder, port 3000 and all `HOMEPAGE_*` variables stay the same; `SPDPAGE_*` works as well. Your YAML files change only when you edit them in the browser.

## Appearance

Open **Settings** with the gear in the footer to choose a theme, wallpaper, glass blur, icon style and section layout. **Classic** brings back the original Homepage look, including `background`, `theme` and `color` from `settings.yaml`.

Theme, wallpaper and icon style can be mixed freely. A wallpaper can be uploaded or fetched from a link; saving a new one of your own removes the previous one. In **Edit > Bookmarks**, next to the groups and links themselves, **Where links are shown** has three choices: buttons with a list above the hosts, the same buttons below the hosts, or the classic groups at the bottom of the page. The buttons are all as wide as the widest one, and **Alignment of the buttons** puts them on the left, in the middle or on the right. As a **Bookmarks menu** all links stand under one button; its own settings, on the same page, choose whether it unfolds or opens as a window and give it an order of its own. **Search** has one place: among the header widgets or beside the page name, and in either place one of four sizes: an icon, a small field, a large field, or all the width that is left. Both are chosen in the gear > **Page layout**; the search engine, suggestions and where results open are there too, under **Search settings**. **Ctrl+K** (**⌘K** on a Mac) jumps to the search. The icon in the field is that of the chosen search engine. **Names of links** in Edit > Bookmarks shows links as icons only, also in the lists that open from the buttons.

When you add a shortcut or bookmark, SPDpage looks for its icon by name, by the title of the page, and otherwise takes the picture the page shows in a browser tab. About 4900 application icons are part of the image, so they work without internet.

Changes are a preview until you press **Save**, which appears beside each setting you have changed; closing the panel without saving puts the previous look back. Saving applies to every device and needs you to choose an edit password, once, in the same panel. If Homepage's own login is on (`HOMEPAGE_AUTH_ENABLED`), that login is used and no edit password is needed. **Change the password** is in the gear > **Language and access**; it asks for the present one and signs the other browsers out. To reset a forgotten password, delete `config/spdpage/edit-access.json` and choose a new one straight away: until then, anyone who can open the page can set it.

**Scaling** in the gear > **Page layout** enlarges or shrinks the whole page, as in Windows. In narrow windows it is limited, and phones keep their own size. **Clock** in the gear > **Language and access** sets 12 or 24 hours for every time on the page.

**Status marks on tiles** shows whether an application answers: a green or red dot, the response time, or nothing. A tile without a check of its own (`ping`, `siteMonitor`, Docker) is checked at its link, once a minute while the page is open. Grey means that the container cannot find the address by its name; give it a DNS server that knows your local names (`dns:` in the compose file).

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

The whole page is available in English, Polish, German, Spanish, French and Italian: choose the language in the gear > **Language and access**. In the other languages Homepage itself is translated by its community and the texts added by SPDpage are in English.

A `greeting` widget is not repeated in the header row: the name of the page stands above it, and a greeting with another text is shown next to that name.

## First start and import

On an empty page a wizard opens by itself: language and edit password, files of an existing Homepage, the look, this computer and the first shortcuts. Every step can be left out. It opens again from the gear > **Wizard and import**, and `SPDPAGE_NO_WIZARD=1` keeps it from opening by itself.

**Import from Homepage** in the same place takes files chosen on your computer. **Replace mine** puts them in place of the present ones; **Add what is missing** takes only tiles and bookmarks that are not here yet. Pictures that the files name can be chosen with them; they are kept in `config/spdpage/icons/`. Afterwards you see which variables (`HOMEPAGE_VAR_...`) and pictures are still missing. One click takes the whole import back.

## Putting bookmarks in order

Everything about bookmarks is in **Edit > Bookmarks**: add a link or a group, tap a link to edit it, choose another group next to it, or change the name and icon of a group.

**Put bookmarks in order** in the same place proposes groups by what the links are for. In a group, applications that do the same stand together, sorted by name: Radarr and Sonarr, then Plex and Jellyfin. A group of yours is used when its name fits or when most of its links are about the same thing; missing groups are added with an icon. Links that SPDpage does not know stay where they are, and so do those you moved by hand, unless you choose **Sort these too**. You can send any link elsewhere and rename every group, and nothing is saved before you agree. Groups without an icon get one that fits their name or their links; your own icons stay. The list of about 1300 applications and websites is part of SPDpage, so your links are not sent anywhere.

## Editing in the browser

**Edit** (the pencil in the footer) opens the editor. Tap a tile to change it, or use the list to add, move and delete shortcuts, sections, bookmarks, hosts and header widgets. The form knows the options of Homepage's service widgets; anything else goes under **More options (YAML)**. **Configuration files** in the gear edits a whole file.

- The editor opens at the edge of the page. Drag it by its heading to make it a window, or on to the left or right edge to dock it there.
- Drag tiles and sections to move them, also between sections. On a phone hold for a moment first.
- Changes go to the same YAML files Homepage uses. Comments stay; spacing may be tidied up.
- Saved passwords and API keys are never sent to the browser. `{{HOMEPAGE_VAR_...}}` stays as it is.
- **Undo last change** steps back through the last 50 saves. Earlier versions, keys included, are kept in `config/spdpage/history/`, readable only by the container's user.
- **Page settings**, in the gear beside **Configuration files** and **Backup**, covers the options of `settings.yaml`: name, language, how links open, folding sections and more.
- **Header widgets** has a form for each kind, such as weather and clock. For weather, type the town and pick it from the list; the names come from Open-Meteo, so SPDpage needs internet for that search. Weather from Open-Meteo needs no key. Where a key is needed, the form links to the page that gives it.
- Each header widget stands on the left, in the middle or on the right of its row, in the order you choose. In `widgets.yaml` this is `side: left`, `center` or `right`.
- A **Link** in the header (Homepage's `logo` widget) has a name, an address and an icon chosen like that of a shortcut. For a website its own picture is taken.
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

**Edit > Hosts and disks > Space on the disks** chooses used or free space of the total; the percentage is always the used part.

### Charts

Press the name of a host to see its processor, memory and temperature over the last 24 hours. SPDpage collects the readings itself, every minute, and keeps averages of five minutes, so the charts fill up after the first start. Open charts stay open in that browser until you close them.

**Edit > Hosts and disks > Charts** chooses, for all hosts, the last 24 hours or a live view. A live chart shows 60 points, so its time follows the refresh: the last minute at every second, the last ten minutes at every ten. It is drawn as often as you choose in **Refresh the readings** (every 2 seconds when it is left at the usual). Live readings come from this machine, from Glances, or from Beszel, whose hub and agent need version 0.13 or newer. They are collected only while someone looks at them. Beszel sends them only to ordinary accounts the system is shared with, not to a superuser account that has no ordinary one beside it.

### Drive health and notifications

Both are described in [Added integrations](integrations.md): [drive health (SMART)](integrations.md#drive-health-smart) and [notifications](integrations.md#notifications) through ntfy, Discord and Telegram.

## Notes

**Edit > Notes** adds notes to the page. They form a section of their own, with a switch like the others; drag it or choose its place in the same form. A line that starts with `- [ ]` gets a box to tick right on the page, and addresses become links. Everyone who can open the page can read them; changing and ticking needs the edit password. They are kept in `config/spdpage/notes.json` and are part of the backup.

## Backup

**Backup** in the gear makes one ZIP with the YAML files, `custom.css`, `custom.js`, themes, wallpapers, and your own files from `/app/public/icons` and `/app/public/images`. Passwords and API keys are left out unless you tick them; then they are encrypted (AES-256-GCM) with the password you choose. Restoring shows what will change first and can be undone. A key missing from the backup is kept from the current setup where the same entry exists.

**Automatic backup** in the same place is off until you switch it on. Choose every day or a day of the week, the hour, how many copies to keep (older ones are deleted) and, if keys should be included, a password. Copies are kept in `config/spdpage/backups/` and can be downloaded, restored or deleted from the list. They lie on the same disk as the settings, so download one now and then or include that folder in the backup of your server.

## On a phone

The gear > **On the phone** shows a code to scan and the steps for each phone. See [SPDpage on a phone](phone.md).

## Your own theme

**Without files:** the gear > **Theme and wallpaper** > **Theme editor**. Start from any theme, choose five colours, transparency, corners and a wallpaper, and the page shows every change at once. The theme is saved as a folder in `config/themes/`, is part of the backup and can be edited or deleted later.

**With files:**

Create `config/themes/my-theme/` with:

- `theme.css`: the colours. Copy `public/spdpage/themes/nebula/theme.css` and change the values.
- `theme.json`: `{ "name": "My theme", "mode": "dark", "wallpaper": "background.webp" }`. `mode` is `dark` or `light`. `wallpaper` is a file in the same folder or a built-in name such as `planet`.
- `icons/` (optional): one-colour SVG files named after the application, such as `plex.svg`.

The theme appears in the panel after a page reload.

## About SPDpage

**Settings > About SPDpage** shows the version, the machine, the system and the container, and checks for a newer release. **Copy the information** prepares it for a bug report. Details of the machine are shown only after the edit password.

## Files SPDpage writes

Everything is kept in `config/spdpage/`: `appearance.json`, `edit-access.json` (a password hash), `alerts.json`, `notes.json`, `metrics.json` (the charts), `icons/` (pictures of linked pages), `wallpapers/`, `backups/` and `history/`. The editor also writes the YAML files, `custom.css` and `custom.js`.
