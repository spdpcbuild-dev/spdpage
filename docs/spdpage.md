# SPDpage

SPDpage reads the same configuration as Homepage 2.11. To switch, change only the `image` line of your compose file. The `/app/config` folder, port 3000 and all `HOMEPAGE_*` variables stay the same. Your YAML files are not modified.

## Appearance

Open **Appearance** in the top bar to choose a theme, wallpaper, glass blur, icon style and section layout. **Classic** brings back the original Homepage look, including `background`, `theme` and `color` from `settings.yaml`.

Changes are saved for every device after you choose an edit password, once, in the same panel. If Homepage's own login is on (`HOMEPAGE_AUTH_ENABLED`), that login is used and no edit password is needed. To reset a forgotten password, delete `config/spdpage/edit-access.json` and choose a new one straight away: until then, anyone who can open the page can set it.

A first look can also be preset in `settings.yaml`. A choice saved in the panel wins over it.

```yaml
spdpage:
  theme: orbit # nebula, orbit, glass, classic or your own theme's folder name
  wallpaper: theme # theme, config, none or builtin:nebula, planet, eclipse, dawn
  blur: 16 # 0-40
  dim: 15 # 0-80
  icons: glass # glass, flat, color
  layout: rows # rows, columns
  bookmarks: menu # menu, sections
```

## Your own theme

Create `config/themes/my-theme/` with:

- `theme.css`: the colours. Copy `public/spdpage/themes/nebula/theme.css` and change the values.
- `theme.json`: `{ "name": "My theme", "mode": "dark", "wallpaper": "background.webp" }`. `mode` is `dark` or `light`. `wallpaper` is a file in the same folder or a built-in name such as `planet`.
- `icons/` (optional): one-colour SVG files named after the application, such as `plex.svg`.

The theme appears in the panel after a page reload.

## Files SPDpage writes

Everything is kept in `config/spdpage/`: `appearance.json`, `edit-access.json` (a password hash) and `wallpapers/`.
