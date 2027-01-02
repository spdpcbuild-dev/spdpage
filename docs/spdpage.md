**English** | [Polski](spdpage.pl.md)

# SPDpage manual

SPDpage reads the same configuration as Homepage 2.11. To switch, change only the `image` line of your compose file. The `/app/config` folder, port 3000 and all `HOMEPAGE_*` variables stay the same; `SPDPAGE_*` works as well. Your YAML files change only when you edit them in the browser.

## Appearance

Open **Settings** with the gear in the footer to choose a theme, wallpaper, glass blur, icon style and section layout. **Classic** brings back the original Homepage look, including `background`, `theme` and `color` from `settings.yaml`.

Built-in themes:

<!-- from the program: themes -->

- **Nebula** (dark)
- **Orbit** (dark)
- **Aurora** (dark)
- **Glass** (light)
- **Sahara** (light)

<!-- end -->

A theme brings its wallpaper. After that wallpaper, blur, dimming and icon style can be mixed freely. A wallpaper can be uploaded or fetched from a link; saving a new one of your own removes the previous one. **My styles** keeps the present look under a name, so that one click brings it back; a chosen style can be overwritten after a change.

Icons in their own colours have a version for dark and for light themes, so that a black logo does not vanish on a dark page. For your own pictures and icons taken from websites, SPDpage prepares display-only contrast variants in your browser when possible. When a picture cannot be inspected, a contrasting outline is used instead. Your original picture and its configured address remain unchanged.

In **Edit > Bookmarks**, below the list of groups, **Where links are shown** has three choices: buttons with a list above the hosts, the same buttons below the hosts, or the classic groups at the bottom of the page. The buttons are all as wide as the widest one, and **Alignment of the buttons** puts them on the left, in the middle or on the right. As a **Bookmarks menu** all links stand under one button; its own settings, on the same page, choose whether it unfolds or opens as a window and give it an order of its own. The placement choices use the singular “as a button” in menu mode; each menu group has compact, right-aligned reorder arrows, a divider, item count and its own expandable list. **Search** has one place, among the header widgets or beside the page name, or is switched off. In either place it has one of four sizes: an icon, a small field, a large field, or all the width that is left. Place and size are chosen in the gear > **Page layout**; the search engine, suggestions and where results open are there too, under **Search settings**. **Ctrl+K** (**⌘K** on a Mac) jumps to the search. The icon in the field is that of the chosen search engine. **Names of links** in Edit > Bookmarks shows links as icons only, also in the lists that open from the buttons.

When you add a shortcut or bookmark, SPDpage looks for its icon by name, by the title of the page, and otherwise takes the picture the page shows in a browser tab. About 4900 application icons are part of the image, so they work without internet.

Changes are a preview until you press **Save**, which appears beside each setting you have changed; closing the panel without saving puts the previous look back. After saving, **Undo** stays there and brings back what was before. Saving applies to every device and needs an edit password. On first use, the panel asks for a one-time setup code. Read it locally on the host using `docker exec spdpage cat /app/config/spdpage/setup-code` (substitute your container name) after opening the setup panel. It is not available via the web API and is removed after a successful setup. Enter the code and choose a password of at least eight characters. For a non-Docker installation read `spdpage/setup-code` inside your configured Homepage config directory; existing edit passwords and sessions are unchanged. If Homepage's own login is on (`HOMEPAGE_AUTH_ENABLED`), that login is used and no edit password is needed. **Change the password** is in the gear > **Language and access**; it asks for the present one and signs the other browsers out. To reset a forgotten password, remove both `config/spdpage/edit-access.json` and `config/spdpage/setup-code` on the server, reload the setup panel to generate a fresh code and read it locally before choosing the new password. Do not share that code. If the code file cannot be created or is damaged, check the permissions of the persistent config folder, remove only the invalid setup-code file, then reload.

**Scaling** in the gear > **Page layout** enlarges or shrinks the whole page, as in Windows. In narrow windows it is limited, and phones keep their own size. **Clock** in the gear > **Language and access** sets 12 or 24 hours for every time on the page.

**Status marks on tiles** shows whether an application answers: a green or red dot, the response time, or nothing. A tile without a check of its own (`ping`, `siteMonitor`, Docker) is checked at its link, once a minute while the page is open. Grey means that the container cannot find the address by its name; give it a DNS server that knows your local names (`dns:` in the compose file).

A first look can also be preset in `settings.yaml`. A choice saved in the panel wins over it.

<!-- from the program: example -->

```yaml
spdpage:
  theme: orbit # nebula, orbit, aurora, glass, sahara, classic, your own theme's folder name
  wallpaper: theme # theme, config, none, builtin:nebula, builtin:planet, builtin:aurora, builtin:eclipse, builtin:dawn, builtin:sahara
  blur: 16 # 0-40
  dim: 15 # 0-80
  icons: glass # color, tile, glass, flat, tint
  layout: rows # rows, columns
  bookmarks: above # above, below, bottom
  hosts: panel # panel, classic
```

<!-- end -->

The whole page is available in English, Polish, German, Spanish, French and Italian: choose the language in the gear > **Language and access**. In the other languages Homepage itself is translated by its community and the texts added by SPDpage are in English.

A `greeting` widget is not repeated in the header row: the name of the page stands above it, and a greeting with another text is shown next to that name.

## Every setting

The names and choices as they stand in the program, with the name of each in `appearance.json` and `settings.yaml` and what is set at first.

<!-- from the program: settings -->

### Gear > Theme and wallpaper

- **Theme** (`theme`). Colours and shapes of the whole page, with their wallpaper. Choices: Nebula `nebula`, Orbit `orbit`, Aurora `aurora`, Glass `glass`, Sahara `sahara`, Classic `classic`. At first: Nebula.
- **Wallpaper** (`wallpaper`). Choices: Follow the theme `theme`, Nebula `builtin:nebula`, Planet `builtin:planet`, Aurora `builtin:aurora`, Eclipse `builtin:eclipse`, Dawn `builtin:dawn`, Desert `builtin:sahara`, None `none`. At first: Follow the theme.
- **Glass blur** (`blur`). How much the wallpaper shows through the panels. From 0 to 40. At first: 16.
- **Wallpaper dimming** (`dim`). Makes the text on the page easier to read. From 0% to 80%. At first: 15%.
- **Icons** (`icons`). Look of the application icons. Choices: Standard `color`, Standard on glass `tile`, White on glass `glass`, White `flat`, Theme colour `tint`. At first: Standard.

### Gear > Page layout

- **Scaling** (`scale`). Size of the whole page: text, tiles and panels. On a phone the page keeps its own size. From 80% to 150%. At first: 100%.
- **Sections** (`layout`). One under another, or side by side. Choices: Rows `rows`, Columns `columns`. At first: Rows.
- **Tiles in a section** (`tiles`). Whether the tiles stretch to the edge. Choices: Fill the full width `fill`, Equal width `even`. At first: Fill the full width.
- **Status marks on tiles** (`status`). Green: the application answers, red: it does not, grey: it cannot be checked. Choices: Hide `hide`, Dot `dot`, Response time `time`. At first: Dot.
- **Widget data mark** (`apiState`). Whether a widget gets its data from the application: key and API. Shown by Portainer, Sonarr, Radarr, Lidarr, Seerr and PlayStation. Choices: Only with a problem `problems`, Always `always`, Never `never`. At first: Only with a problem.
- **Tile preview** (`preview`). The whole tile with its history, in a window of its width. On a phone it opens with a tap. Choices: Off `off`, On click `click`, On pointing `hover`. At first: On click.
- **Availability** (`uptime`). Squares on tiles with a widget: each is one check. The server also checks while the page is closed. Choices: Show `show`, Hide `hide`. At first: Show.
- **Search** (`searchPlace`). In one place only: beside the page name or in the row below it. Choices: Header widgets `row`, Beside the page name `name`, None `off`. At first: Header widgets.
- **Search size** (`searchSize`). Icon only, or a field with the shortcut and the icon of your search engine. Choices: Icon `icon`, Small field `short`, Large field `large`, Full width `fill`. At first: Full width.
- **Hosts** (`hosts`). Panel with charts, or the widgets of the original Homepage. Choices: Panel `panel`, Classic `classic`. At first: Panel.

### Gear > Language and access

- **Clock** (`clock`). For every time on the page: the clock, charts, calendar and copies. Choices: Automatic `auto`, 24 hours `24`, 12 hours `12`. At first: Automatic.

### Gear > Notification settings

- **Needs attention** (`attention`). A glowing mark at the top of the page when a tile, host or disk has a problem; a click unfolds the list. Choices: Show `show`, Hide `hide`. At first: Show.
- **Since the last visit** (`news`). What happened while you were away, on the second page of the notifications. Choices: Show `show`, Hide `hide`. At first: Show.

### Gear > Application updates

- **Tell about newer versions** (`updates`). A mark on the tile when Dozzle finds a newer image. SPDpage only tells: a click opens the container in Dozzle, where you update it. Choices: Show `show`, Hide `hide`. At first: Show.

### Edit > Bookmark settings

- **Where links are shown** (`bookmarks`). Choices: Above the hosts, as buttons `above`, Below the hosts, as buttons `below`, Classic, at the bottom of the page `bottom`. At first: Above the hosts, as buttons.
- **Look of the link buttons** (`linksView`). Choices: Small tiles `small`, Large tiles `large`, Bookmarks menu `single`. At first: Small tiles.
- **Alignment of the buttons** (`linksAlign`). Choices: On the left `left`, In the middle `center`, On the right `right`. At first: On the left.
- **How the menu opens** (`menuOpens`). Choices: Unfolds under the button `drop`, As a window `window`. At first: Unfolds under the button.

### Gear > Page settings > Global chart settings

- **Charts** (`hostCharts`). Choices: Last 24 hours `day`, Live `live`. At first: Last 24 hours.
- **Refresh the readings** (`hostsEvery`). Applies to all SPDpage charts and host readings. Actual history depends on the source. Shorter intervals increase load. From 1 s to 10 s. At first: Usual (Beszel once a minute). Opted-in widget charts keep collecting while the dashboard is open, including with a closed preview; source-native histories are retrieved from their own service. Local session samples are not persisted across a full dashboard reload.

### Edit > Hosts and disks

- **Space on the disks** (`diskSpace`). Choices: Used of the total `used`, Free of the total `free`. At first: Used of the total.

<!-- end -->

## First start and import

On an empty page a wizard opens by itself: language and edit password, files of an existing Homepage, the look, this computer and the first shortcuts. Every step can be left out. It opens again from the gear > **Wizard and import**, and `SPDPAGE_NO_WIZARD=1` keeps it from opening by itself.

**Import from Homepage** in the same place takes files chosen on your computer. **Replace mine** puts them in place of the present ones; **Add what is missing** takes only tiles and bookmarks that are not here yet. Pictures that the files name can be chosen with them; they are kept in `config/spdpage/icons/`. Afterwards you see which variables (`HOMEPAGE_VAR_...`) and pictures are still missing. One click takes the whole import back.

## Putting bookmarks in order

Everything about bookmarks is in **Edit > Bookmarks**: add a link or a group, tap a link to edit it, choose another group next to it, or change the name and icon of a group.

**Put bookmarks in order** in the same place proposes groups by what the links are for. In a group, applications that do the same stand together, sorted by name: Radarr and Sonarr, then Plex and Jellyfin. A group of yours is used when its name fits or when most of its links are about the same thing; missing groups are added with an icon. Links that SPDpage does not know stay where they are, and so do those you moved by hand, unless you choose **Sort these too**. You can send any link elsewhere and rename every group, and nothing is saved before you agree. Groups without an icon get one that fits their name or their links; your own icons stay. The list of about 1300 applications and websites is part of SPDpage, so your links are not sent anywhere.

## Editing in the browser

**Edit** (the pencil in the footer) opens the editor. Tap a tile to change it, or use the list to add, move and delete shortcuts, sections, bookmarks, hosts and header widgets. The form knows the options of Homepage's service widgets; anything else goes under **More options (YAML)**. **Configuration files** in the gear edits a whole file.

- On desktop, drag the editor or settings by its heading to move the window. Drop it at either edge to dock it. Resize a floating panel by dragging its side, bottom or bottom corner, just like the bookmarks window. The editor docks at 546 CSS pixels on either side (30% wider, limited by the viewport and scaling). Group names use the free width; edit and reorder buttons, a divider, item count and disclosure arrow stay aligned on the right, including in floating and phone layouts. Each panel separately remembers its docked side or floating size and position in the browser, including after closing and reopening. On phones the panels fill the screen as before and do not change desktop geometry. Group and item names in both editors use compact 14px text, retaining multiline wrapping and the original touch targets.
- Drag tiles and sections to move them, also between sections. On a phone hold for a moment first.
- Changes go to the same YAML files Homepage uses. Comments stay; spacing may be tidied up.
- Saved passwords and API keys are never sent to the browser. `{{HOMEPAGE_VAR_...}}` stays as it is.
- **Undo last change** steps back through the last 50 saves. Earlier versions, keys included, are kept in `config/spdpage/history/`, readable only by the container's user.
- The field **IP address and port** of a bookmark or a shortcut (before 29 December 2026 “Private comment”) is seen only with editing unlocked. In YAML it is still `comment`, so saved values stay.
- **Page settings**, in the gear beside **Configuration files** and **Backup**, covers the options of `settings.yaml`: name, language, how links open, folding sections and more.
- **Section display** has three choices: **Collapsible – with switch panel** (the default, with the switches under the hosts and folding by headings), **Collapsible – without switch panel** (headings still fold sections, but the switch panel is hidden on desktop and phone), or **Always expanded** (all visible sections are open and their headings cannot fold them). The browser keeps remembered folded states for a return to a collapsible mode. The choice uses the existing `disableCollapse: true` for Always expanded, and `hideSectionSwitches: true` for hiding switches only; neither is needed for the default.
- **Header widgets** has a form for each kind, such as weather and clock. For weather, type the town and pick it from the list; the names come from Open-Meteo, so SPDpage needs internet for that search. Weather from Open-Meteo needs no key. Where a key is needed, the form links to the page that gives it.
- Each header widget stands on the left, in the middle or on the right of its row, in the order you choose. In `widgets.yaml` this is `side: left`, `center` or `right`.
- A **Link** in the header (Homepage's `logo` widget) has a name, an address and an icon chosen like that of a shortcut. For a website its own picture is taken.
- Many service widgets show where their API key comes from.
- **Needs attention:** when something is wrong, an orange icon with softly glowing words appears at the top of the page, on the left of the search, so the search and the bookmarks button stay in place when it comes and goes. A click unfolds a shade like the one on a phone: a click on an entry takes you to the tile or host, the small bin beside it clears it, and the bin at the bottom clears all. A cleared entry comes back only when the problem ends and happens again, or when more requests wait; this is remembered in the browser. Applications and hosts are listed only after they have failed without a break for the time set in **Gear > Notification settings**: any number from 1 to 60 minutes, 15 at first. The same time is used for external notifications. Hosts are watched all the time, applications while the page is open, every 5 minutes. Disks, SMART and requests are shown at once. In **Gear > Notification settings** you also choose **Notification categories** (`attentionAbout`): shortcuts and containers, widgets, blocked downloads, requests, and for hosts separately: no answer, CPU, RAM, temperature, disk space and SMART. The CPU and RAM limits are those of the notifications. Tiles in folded sections are not read, so they are not on the list. Pages for the family do not have it.
- **Availability on tiles:** each tile with a widget has a row of squares, one for each check: green works, red does not answer, yellow tries again, grey has no data. The server asks also while the page is closed, at first every 60 seconds with one try, as Uptime Kuma does. An application is asked at its own check (`siteMonitor` or `ping`), otherwise at its link, and when this container does not know that name, at the address of the widget. An answer up to 403 counts as working. In **Gear > Page layout** you can hide the squares, which also stops the checks, and set the interval (`uptimeEvery`, 20–3600 s), the tries before a failure (`uptimeRetries`, 0–10), the time between them (`uptimeRetryEvery`, 20–3600 s) and how long to wait for an answer (`uptimeTimeout`, 1–120 s).
- **Tile preview:** the tile shows all the numbers that are on, and its window the rest: availability of the last day and week, the numbers, whole lists, a newer version and recent breaks. The window is as wide as the tile, fits the screen and scrolls. In **Gear > Page layout** choose whether it opens on click, on pointing or not at all. An **extended** tile has its lists and pictures on the page as well. A click on the name still opens the application.
- **Newer versions:** a mark on the tile when Dozzle finds a newer image of its container. SPDpage only tells: a click on the mark, or on the entry in the notifications, opens the container in Dozzle, where you update it. The only source is a tile with the Dozzle widget. **Gear > Application updates** has the switch, the address a click leads to (`dozzleLink`; empty means the link of the Dozzle tile), the state of Dozzle with **Check now**, and the container of each tile (`updatesOf`). By itself a tile gets the container named in the shortcut (`container`), or the only one of the same name or kind; where that is not certain there is no mark until you choose one. Dozzle asks for newer images at most once an hour, and after an update the mark goes away within about 10 minutes.
- **Since the last visit:** new episodes, films and albums, breaks of applications of at least 2 minutes that are over, disks that changed by at least 0.5% and newer versions. It stands on a second page of the notifications, moved with a finger or with the names above, and never counts as needing attention. A visit ends after 30 minutes without the page in view; each browser remembers its own. **Gear > Notification settings** has the switch and the categories (`newsAbout`).
- **Ctrl+K** finds applications, bookmarks, hosts and settings, with or without accents. Enter on a setting opens its page and marks it.
- Tiles of Plex, Jellyfin, Emby, qBittorrent, Immich, Portainer, Sonarr, Radarr, Lidarr and Seerr have a second look, switched in the form of the shortcut: **Extended: lists and pictures on the tile**. When it is off, the lists wait in the preview. The tiles of games, Dozzle and RustDesk have the same switch, on at first. What each one shows is in the [list of added widgets](added-widgets/README.md).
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

## Pages for the family

**Settings > Pages for the family** makes simple pages at addresses of their own, such as `/home`, with large tiles, a clock, the weather and a search field. Each has its own theme and wallpaper. How to choose what they show is in [Added integrations](integrations.md#pages-for-the-family).

The theme selector in the family page header changes only that page’s theme. The choice is stored on the server and applies on every device; a separately selected wallpaper is preserved. No general settings or editor access is needed. Anyone who can access the page can change its theme.

In the settings for a saved family page, **Download Windows desktop shortcut installer** downloads a readable .cmd file pointing to that page on the SPDpage address you are using. Transfer it to the family member and run it under their Windows account; no administrator privileges are required. The installer uses the actual Desktop directory (including redirected desktops), creates a .url shortcut for the default browser, and leaves an existing matching shortcut or unrelated same-name file untouched. Run it from a URL that the household PC can reach.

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

Everything is kept in `config/spdpage/`:

<!-- from the program: files -->

- `appearance.json`: the look and the layout
- `edit-access.json`: a hash of the edit password
- `setup-code`: a one-time local setup code (removed after configuring the edit password)
- `alerts.json`: notifications
- `discovery-settings.json`: application discovery settings
- `discovery-state.json`: discovery history, decisions and recovery archive
- `alerts-state.json`: what was already reported
- `pages.json`: pages for the family
- `auto-backup.json`: when the backup is made by itself
- `metrics.json`: readings for the charts
- `uptime.json`: availability of applications and their breaks
- `updates.json`: newer versions that were found
- `news.json`: breaks of hosts and sizes of disks
- `icons/`: pictures of linked pages and those from an import
- `wallpapers/`: your own wallpapers
- `backups/`: backups made by themselves
- `history/`: earlier versions of the files

The editor also writes the YAML files, `custom.css` and `custom.js`. Your own themes are in `config/themes/`.

<!-- end -->

## Caddy discovery

**Automation requires the SPDpage process to have read access to the JSON file.** The `:ro` mount blocks writes from the container. Grant read access on the host. Choose one of the methods below. Keep the Caddy admin API and socket private.

### One SPDpage container and a Caddy file

If Caddy saves its active configuration to `autosave.json`, you can mount this file without an additional container. **Any process running as the permitted UID with access to the path can read the entire configuration, including any secrets.** Choose the filtered export if you cannot share the whole file.

Merge the variable and mount into your existing Compose service. Replace the example path with the actual file on the host. The file must exist before you recreate the container.

```yaml
services:
  spdpage:
    environment:
      SPDPAGE_CADDY_CONFIG: /run/caddy/autosave.json
    volumes:
      - /srv/example/caddy/autosave.json:/run/caddy/autosave.json:ro
```

After recreating the container, check the UID and GID of `next-server` with `sudo docker top spdpage -eo pid,uid,gid,comm`. If scanning reports permission denied, use a Linux file ACL to grant read access to that user only. This example assumes UID and GID `1000` without ID remapping. With remapping, use the host UID for `setfacl` and the container IDs for `docker exec`. Adjust the container name and path as needed.

```sh
sudo setfacl -m u:1000:r-- /srv/example/caddy/autosave.json
sudo getfacl -cn /srv/example/caddy/autosave.json
sudo docker exec --user 1000:1000 spdpage sh -c 'node /app/scripts/caddy-export.mjs --input "$SPDPAGE_CADDY_CONFIG" --check'
```

The check prints counts without the configuration contents. In **Settings → Automation**, enable scanning, save and select **Scan now**. Check the latest history entry. Leave cleanup disabled if the result shows `complete: false`.

CaddyUI sends changes to the Caddy API. Ordinary in-place writes preserve the ACL. If a new file replaces the old one, recheck permissions, restore the ACL if needed and recreate the SPDpage container because a single-file mount may still refer to the old file.

### Filtered export

Share a dedicated directory read-only (for example `/srv/example/export:/run/spdpage:ro`) and set `SPDPAGE_CADDY_CONFIG=/run/spdpage/caddy.json`. Mount the directory so atomic file replacements are visible. Only the producer should have write access. Give the dashboard read access through the file owner or group (file mode 0640). For separate machines, deliver only the filtered file over a trusted channel, preserving timestamps in its contents.

The optional exporter runs with Node.js 24 from the repository root or the matching SPDpage image. Use **one** of these examples, replacing the paths and port. Create the output directory first. Use `--check` in place of `--dir ... --watch` to print counts only.

```sh
node scripts/caddy-export.mjs --api http://127.0.0.1:2019 --dir /srv/example/export --watch
node scripts/caddy-export.mjs --socket /run/example/admin.sock --dir /srv/example/export --watch
caddy adapt --config /etc/caddy/Caddyfile --adapter caddyfile | node scripts/caddy-export.mjs --input - --dir /srv/example/export
node scripts/caddy-export.mjs --input /srv/example/active.json --dir /srv/example/export
```

- **Live configuration.** The exporter reads only `GET /config/apps/http/servers/` on loopback (IPv4 or IPv6) or a local Unix socket. It rejects redirects. Keep admin access private. With Caddy in Docker, the exporter can share Caddy’s network namespace. For example, with `CADDY_CONTAINER` and `SPDPAGE_IMAGE` set, run `docker run --rm --network "container:$CADDY_CONTAINER" --user "$(id -u):$(id -g)" --no-healthcheck --entrypoint node -v /srv/example/export:/export "$SPDPAGE_IMAGE" scripts/caddy-export.mjs --api http://127.0.0.1:2019 --dir /export --watch`. Keep SPDpage itself on its usual network.
- **No admin API.** Run the file or pipe example once a minute with your scheduler, only against the configuration actually in use. Adapt with the same Caddy modules, environment and imports. A file can diverge from the running configuration after API edits or a resume. A successful file read alone cannot establish that Caddy is running. Leave cleanup off without reliable live data. Existing installations can still mount a trusted, sanitized `apps.http.servers` JSON snapshot directly. Raw Caddyfile text is unsupported. Only exporter snapshots carry freshness information.
- **Availability.** Add `--probe-names` only for trusted configurations to check a single named backend such as `photos:8080` over TCP from Caddy’s network. The export records success without the internal name or a guessed IP. A TCP connection does not validate application content. Automatic IP comments, widget URLs and cleanup still require a literal IP. Exact DNS root routes on HTTP 80 and HTTPS 443 are supported. Mixed or conditional routes can make the scan partial and suspend cleanup.
- **Interruptions.** Live mode refreshes every minute. A failed export is marked unavailable. An export older than three minutes is rejected. After an interruption cleanup needs fresh confirmations. Keep the clocks synchronized.

### Scanning

In Settings → Automation, enable scanning and select a default bookmark group. The first successful scan matches existing links and stages missing responsive applications for approval; later new applications can be added automatically. Cleanup is off by default and requires an unambiguous upstream IP and a healthy monitored host with that exact address. An empty, unreadable or ambiguous snapshot is not proof of removal. Existing configured Docker and Portainer connections enrich a Caddy application only when the exact IP and port match; they do not discover new bookmarks on their own. No container labels or new API access are required. The optional SPDpage link in notifications is shared only after the owner enters it in Automation settings. Discovery is conservative; verify it with the actual proxy export before enabling cleanup. Backups with an encryption password preserve archived widget credentials; unencrypted backups omit archived YAML.

**Local bookmark editing.** In any bookmark layout, unlock editing and use the local switch. Green status stays visible while active; red status disappears after five seconds. Edit or reorder only bookmarks, without entering whole-dashboard editing. In Settings, the separate **Bookmark and widget proposals** subpage offers existing Caddy routes above widget suggestions, with a horizontal divider and the shared settings scrollbar. It never makes or suggests DNS changes. The family theme switch is now at the bottom of the family page.

## Working with the new features in 1.0.7

### Find your settings and resize the panels

1. Open **Settings** (gear) in the dashboard. The menu now has four groups: **Appearance and use** (Page settings, Theme and wallpaper, Page layout, Language and access, On the phone, Pages for the family); **Automation and notifications** (Automation, Bookmark and widget proposals, Notifications, Notification settings); **Administration** (Configuration files, Wizard and import, Backup, Diagnostics); and **Information** (About SPDpage).
2. Open the required subpage. On desktop, drag the panel header to float it or dock it at an edge. Drag the sides, bottom or lower corners of a floating window to resize it. The Edit and Settings windows remember their own sizes and positions in this browser; the phone layout is independent.
3. On a clean installation, unlock editing with the first-run setup code from the server and choose the edit password. Do not reset a working installation just to test this; existing credentials stay valid. See [First start and import](#first-start-and-import).

### Hide and restore a dashboard section

1. Unlock editing and open **Edit**. Select the service section whose visibility you want to change.
2. Turn on **Hide on home page** and save. The section no longer occupies space on the main dashboard; its services, widget configuration and order remain stored.
3. Return to the same section editor and switch **Hide on home page** off to restore it. This is separate from collapsing a section. Hiding on the home page does not hide the section on a family page.

### Discover applications and review proposals

1. Set up a read-only Caddy JSON source as described in [Caddy discovery](#caddy-discovery). Test access as the actual container user; the application must not receive write access to Caddy or access to the open administration port. The filtered export is preferred where a full Caddy configuration contains secrets.
2. In **Settings → Automation**, enable scanning, configure the interval, default bookmark group and the behaviour for newly detected widgets. Save and select **Scan now**. On the first successful scan review the initial candidates; subsequent newly discovered existing routes can add bookmarks automatically according to the settings. Cleanup is off by default; only enable it after checking that the source and host checks are reliable.
3. Open **Settings → Bookmark and widget proposals**. Bookmark proposals are at the top; widget proposals are lower down, with a shared scrollbar and an orange accent. Review and add or reject each proposal; for a widget choose its group and enter any required access details. SPDpage detects existing DNS routes and never creates DNS entries or modifies Caddy. Review history and the recovery archive in Automation when needed.
4. To change a bookmark only, unlock editing and use the local switch in the bookmark area. The green status stays while the bookmark editor is active; use the pencil to update a link or its group and use the bookmark ordering controls. Turn the switch off: the red notice disappears after about five seconds. This does not enable whole-dashboard editing. Hold a bookmark on mobile to open its editor. Ctrl + left-click displays the private IP/port comment with a copy control; Ctrl + right-click copies the address directly. The responsive group separators remain aligned when titles wrap.

### View alerts and configure notifications separately

1. Open **Settings → Notifications** for the informational view. Current host and disk problems are shown first, then automation events. There are no edit, group-change or save actions in this view.
2. Open **Settings → Notification settings** to configure your supported channels (ntfy, Discord, Telegram), which host and automation events to send, and thresholds. CPU and RAM alerts start at 90% and are opt-in. Save your changes; existing channel configuration is preserved. Failed deliveries retry only the affected channels.
3. To inspect an integration, open **Settings → Diagnostics** with editing unlocked. The protected diagnostic view includes the status of PSN, Portainer, Sonarr, Radarr, Lidarr and Seerr and the age of the last successful read; the report omits private configuration. Use the existing host and disk settings for monitoring sources; this dashboard does not restart containers.

### Personal pages, widgets and appearance

- **Settings → Pages for the family**: select services for a family page; each page can have its own ordering and overrides for names, icons, descriptions and widget details. Its theme selector is in that page's footer. Download the Windows desktop shortcut when useful.
- The custom image/icon contrast adjustment is for display only; original pictures and URLs are unchanged. Widget labels follow the chosen UI language where translated; manually entered names remain yours. When entering a widget base URL, follow the localized trailing-slash hint if shown.
- For a visual guide, see the [product screenshots](https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/screenshots.md#new-in-spdpage-107--nowości-w-spdpage-107) and the separate sections above for backups, themes, host monitoring and phone installation.
