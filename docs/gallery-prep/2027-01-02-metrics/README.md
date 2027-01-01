**English** | [Polski](README.pl.md)

# Native observed-metric widget gallery

SPDpage captures were refreshed using preparation base `00ad27fdbb33efa95b196ba378925df3c9668db4` plus the six-language FRITZ!Box direction-label correction and explicit global live mode/2-second cadence included with the refresh. The unchanged native Homepage compact reference is v2.11.0, commit `97a69822f95b7ca62e8f1b1e6f551875b92433c0`. It is not a public release or a Docker image update.

Eight widgets: FRITZ!Box, Syncthing, Argo CD, Watchtower, Zabbix, Download Station, SABnzbd and BookOrbit. Their existing widget API contracts are covered by deterministic fixtures; no actual user devices, activity, file names, credentials or live API calls are used. BookOrbit's chosen compact fields are library aggregates, not personal reading status.

## Reproduce

From the exact SPDpage checkout with its locked dependencies installed, install the Python Playwright and Pillow packages and a compatible Chromium. Set `CHROMIUM` to its executable path, or leave it unset for Playwright's installed Chromium.

```bash
python scripts/widget-gallery-metrics/capture.py --out docs/gallery-prep/2027-01-02-metrics/spdpage --port 3986
python scripts/widget-gallery-metrics/capture.py --compact --out docs/gallery-prep/2027-01-02-metrics/spdpage-compact --port 3988
```

For the compact comparison, clone Homepage v2.11.0, install compatible locked dependencies and copy only `scripts/widget-gallery-metrics/` into its `scripts/` directory. From that checkout run:

```bash
python scripts/widget-gallery-metrics/capture.py --upstream --icon-root /path/to/spdpage/public/spdpage/icons --out /path/to/spdpage/docs/gallery-prep/2027-01-02-metrics/homepage --port 3987
```

Both harnesses capture native widget components and existing theme styles in English and Polish, light and dark. Only card arrangement and fixture labeling belong to the harness. SPDpage's existing SWR requests are revalidated at 0, 30 and 60 seconds by the browser harness; the API mock returns the next typed response. The production metric observation hook records real changes from those responses; no historical series is seeded or manually drawn. The test asserts that each enabled chart displays exactly three observed points. Homepage uses the last matching fixture response and captures its genuine compact widget, with no imitation expanded mode.

The capture manifest records the source base SHA, with uncommitted capture-specific changes described above, UI text, dimensions, requests, errors and chart point counts. These fixture responses demonstrate the application rendering path; they are not observations from live upstream services or a deployed instance.

## Verified output

96 WebP browser captures: 32 extended SPDpage, 32 compact SPDpage and 32 compact Homepage. All three manifests have 0 unknown routes and 0 browser errors, with every expected fixture endpoint requested. Extended views show 22 independently selected charts per language/theme, each with three observations (264 points total). Compact captures contain no extended chart. Five focused runtime test files passed (51 tests). Visual review found an inherited FRITZ!Box direction-label translation issue. Current SPDpage captures show the corrected runtime labels in all six languages; the unchanged Homepage source retains the upstream labels. These remain native captures, not corrected mockups.

Use `sha256sum -c SHA256SUMS` here to check all 96 images and three capture manifests. The gallery is a native component-level browser harness, not a fully deployed service.

Refresh: all 64 SPDpage captures (expanded and compact) now reflect global chart control and clear FRITZ!Box download/upload translations. The unchanged upstream comparison intentionally retains its original labels. All 22 selected charts per variant show three actual fixture responses.
