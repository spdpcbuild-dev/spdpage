# Notice

SPDpage is a modified version of Homepage.

- Original work: Homepage, https://github.com/gethomepage/homepage
- Forked from: release v2.11.0, commit 97a69822, on 2026-12-24
- Original authors: the Homepage contributors; their commits are kept in this repository's history
- Licence of the original and of SPDpage as a whole: GNU General Public License v3.0, see [LICENSE](LICENSE)

The name and logo of Homepage belong to their owners. SPDpage uses its own logo; the file `public/homepage.ico` keeps the original file name only.

## Changes

| Date       | Change                                                                                                                                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-24 | Fork created. Removed the original's GitHub automation, funding and Crowdin settings. New README, notice and contributor files. Corrected the licence label of the Docker image to GPL-3.0.                                                   |
| 2026-12-24 | Added themes, wallpapers, one-colour icons, the appearance panel, the edit password and a new section layout (`src/spdpage`, `public/spdpage`, `src/pages/api/spdpage`), and connected them in the main page, document and icon components.   |
| 2026-12-24 | Added the editor, hosts panel, ZIP backup, own logo and an image build started by hand or by a version tag. Links to releases point to SPDpage.                                                                                               |
| 2026-12-24 | 0.9.5-0.9.8: bundled application icons and icon search, links as buttons above or below the hosts, up to 10 hosts, disk groups, wide calendar, forms for header widgets and page settings, six languages, reasons why a host does not answer. |
| 2026-12-24 | 0.9.9: NetMap widget, notifications, 24-hour charts, drive health, automatic backup, dragging, movable editor, header links, Ctrl+K, guides for added integrations, image for arm64, daily check for Homepage releases.                       |
| 2026-12-24 | 1.0.0: search engine icon in the top field, alignment of the header row, charts that stay open.                                                                                                                                               |
| 2026-12-24 | 1.0.1: sections switched with small sliders, under one button on phones.                                                                                                                                                                      |
| 2026-12-24 | 1.0.2: HBM widget, notes, sides, order and dragging of header widgets, one place for search, live charts, new settings panel with an About page, `SPDPAGE_*` names for the environment variables.                                             |
| 2026-12-25 | 1.0.3-1.0.5: tiles of game platforms, Dozzle and RustDesk, extended tiles, pages for the family, new editor of notes, own styles, scaling, releases made by GitHub, project page.                                                             |
| 2026-12-25 | 1.0.6-dev: putting bookmarks in order, theme editor, wizard of the first start, import from Homepage, installation on a phone.                                                                                                                |

## Bundled third-party parts

- IBM Plex Mono, SIL Open Font License 1.1 (`src/styles/font/IBMPlexMono-LICENSE.txt`)
- Manrope, SIL Open Font License 1.1, Copyright 2019-2021 The Manrope Project Authors (https://github.com/sharanda/manrope)
- Material Design Icons, Apache License 2.0 (`src/spdpage/glyphs-LICENSE.txt`, section icons in `public/spdpage/sections`)
- npm packages under their own licences, listed in `pnpm-lock.yaml`

Bundled application icons: [dashboard-icons](https://github.com/homarr-labs/dashboard-icons) by Homarr Labs, Apache-2.0 (`LICENSE-Apache-2.0.txt` in `public/spdpage/icons`), resized to 128 px, with a one-colour version of each made by `scripts/icon-pack.py`.

Product logos shown by the dashboard are trademarks of their owners.

The SPD PC icon in `public/spdpage/spdpc.png` is the mark of the author of SPDpage (https://spdpc.pl). It is not covered by the GPL: please replace it in your own fork.
