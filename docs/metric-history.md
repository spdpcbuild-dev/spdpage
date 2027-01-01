**English** | [Polski](metric-history.pl.md)

# Observed metric history

SPDpage's compact widgets already read numeric values from their configured services. For the audited widgets below, an optional extended view can chart the changes observed by the open dashboard (or its separate details window).

## Configuration

1. Edit a shortcut and its widget with the pencil.
2. In Additional settings, select individual charts on or off; Standard view opens selected data in the preview, Extended view shows it permanently on the tile without opening the preview. By default the first two available chart options are selected.
3. Save. The compact tile's values and their switches stay unchanged. A chart can use a value hidden in the compact tile, provided the widget's existing data supplies that field.

Example in `services.yaml`:

```yaml
- Monitoring:
    - Router:
        widget:
          type: fritzbox
          url: http://fritz.box
          fields: [connectionStatus, uptime, received]
          extended: true
          metricHistory: fritzbox.down,fritzbox.up
```

Set `metricHistory: none` to disable all charts while retaining the extended view. The option contains stable field IDs, not translated names.

## Supported charts

| Widget | Audited chart fields |
| --- | --- |
| Arcane | running, stopped and total containers; images, used and unused images, image updates |
| File Browser | available, used and total storage |
| Omada | connected APs, active users, alerts, gateways and switches |
| evcc | reported PV, grid, home and charger power (W) |
| Gatus | aggregate uptime, up and down targets |
| Healthchecks | up/down check counts in aggregate mode (not a single UUID) |
| Prometheus | up, down and total targets |
| Docker | CPU, memory, received and transmitted bytes (existing Docker widget configuration) |
| Proxmox | cluster/node CPU and memory |
| pfSense | load, memory, temperature and disk (when available) |
| OPNsense | CPU, WAN transmitted and received bytes |
| Unraid | CPU, available/used memory, memory utilization, array used/free space and utilization, unread notifications |
| FRITZ!Box | actual and maximum download/upload rates, total bytes received/sent, uptime |
| Syncthing relay (`strelaysrv`) | data relayed, active sessions, connections |
| MySpeed | download, upload and ping from the latest test |
| NZBGet | transfer rate, remaining and downloaded bytes |
| pyLoad | transfer rate, active, queued and total downloads |
| Transmission, Deluge, Flood | download and upload rates, incomplete and completed torrent counts |
| qui | download and upload rates, total and errored torrents, free space |
| Tdarr | saved storage |
| JDownloader | total and remaining download size, download speed, download count |
| ruTorrent | active torrents, download and upload rates |
| Syncthing | completion, connected peers, errors and storage |
| Argo CD | applications; synced, out-of-sync and health counts |
| Watchtower | scanned, updated and failed container counts |
| Zabbix | trigger counts by severity |
| Autobrr | approved and rejected pushes, filter and indexer counts |
| DevelancacheUI | cache hit and miss bytes |
| Download Station | download/upload rates and incomplete/completed task counts |
| FileFlows | queued, processing and processed files; failed count in API v2 only |
| Medusa | future episode count, queued episodes, active series |
| Mylar | series, total issues and wanted issues |
| Readarr | wanted, queued and available books |
| slskd | download/upload API entry counts, shared files |
| Sportarr | wanted, queued and league counts |
| Unmanic | active/total workers and pending records from the existing request |
| ESPHome | online, offline, not-online, unknown and total devices |
| OctoPrint | actual tool and bed temperatures (°C), job completion (%) |
| DiskStation | free volume size, CPU, memory and uptime |
| QNAP | CPU, memory, temperature and selected volume/pool usage |
| OpenMediaVault | service, SMART or download counts depending on selected RPC method |
| TrueNAS | reported load, alert count and uptime; disk details in the separate v2 read-only view |
| UniFi Drive | total, used and available storage |
| SABnzbd | reported transfer rate (B/s), queue count |
| Atsumeru | series, archives, chapters and categories |
| Booklore | library and book counts; excludes personal reading status |
| BookOrbit | books, authors, series and storage; excludes personal reading status |
| Calibre-Web | book, author, category and series counts |
| Channels DVR | shows, recordings, scheduled recordings and passes |
| Ombi | pending, approved and available request counts |
| Suwayomi | downloaded and not-downloaded chapter counts; compact API field selection applies |
| TubeArchivist | pending downloads, video, channel and playlist counts |
| Karakeep | bookmark, favorite, archived, highlight, list and tag counts only |
| Linkwarden | link, collection and tag counts |
| Mailcow | aggregate domain, mailbox, message and storage totals (no addresses or domain names) |
| Trilium | active note count and database size (not version) |
| Vikunja | project count and current aggregate task counts, no task titles |
| HDHomeRun | channel and HD channel counts, selected tuner signal strength, signal quality and symbol quality (%) |
| Homebox | item, warranty, location, label and user counts |
| Mealie | recipe, category, tag and user counts |
| Paperless-ngx | inbox and total document counts |
| Plant-it | plant, event, photo and species counts |
| ChangeDetection.io | observed and changed count |
| FreshRSS | unread and subscription counts |
| Miniflux | unread and read counts |
| GameDig | players, latency, max players and bots |
| Minecraft | players and latency |
| Mastodon | instance user, status and domain counts |
| Azure DevOps | total, own and approved pull request counts |
| GitLab | projects, merges, issues and groups |
| HBM | seven restricted homepage aggregate counters: passed, warning, failed, alarms, hosts, queued, schedules |

| LubeLogger | vehicle, record and reminder counts (opt-in) |
| Tandoor | recipes, keywords and users |
| Wallos | active subscription count (opt-in) |
| Ghostfolio | existing period performance percentages only (opt-in) |
| SparkyFitness | existing calorie and step statistics only (opt-in) |
| Dispatcharr | aggregate stream/channel/client and bitrate readings |
| Tracearr | aggregate streams, transcodes, direct play and bitrate |
| xTeVe | existing stream counts |
| YourSpotify | existing aggregate songs, listening time and artist count (opt-in) |

## Scope and limitations

- These are 300 chart fields for 82 runtime widget types, with no change to compact layout or upstream queries. OctoPrint now retains a valid 0°C or 0% reading rather than treating it as missing. Existing dedicated extended views (for example Netdata, PeaNUT and Uptime Kuma) are independent.
- Charts show only finite, explicitly typed numeric measurements already supplied to the widget. Formatted strings, booleans, unsupported fields, account identifiers and credentials are not converted into chart data. Missing measurements are not replaced with zero.
- Only a selected chart records observed value changes, with a bounded number of retained changes or unavailable markers per field according to the global chart mode. Repeated identical values are not new observations. Time is the browser's observation time, **not** an upstream historical timestamp. The chart may start with a single actual point, and it breaks across missing readings. It is not a time-sampled monitoring database.
- History is local to the mounted extended view. Closing the view, reloading the page, or turning off a chart discards that chart's observations. A dashboard and a details window are independent. Changing a widget connection or account starts a new history automatically after saving. Opaque, server-issued configuration revisions isolate cached readings and reject obsolete requests; credentials and connection URLs are not encoded in readable form. Chart-only selection changes do not clear other selected histories.
- No extra polling, cookies, local storage, server storage, or recording while the page is closed. Refresh frequency is the compact widget's existing behavior. If a widget option suppresses a field entirely (for example pfSense's optional disk reading), enable the corresponding widget field to obtain measurements. FRITZ!Box needs at least one enabled compact field in the corresponding SOAP group (for example received bytes activates the transfer group). Its existing proxy types only exact unsigned decimal SOAP readings; ambiguous or localized numeric strings remain unavailable by design.
- The observed metric history feature is part of SPDpage, not the standalone Homepage widget add-on.

Unmanic pending totals may appear as a single point because the existing widget reads its queue on mount. In Download Station, an absent constituent transfer or size reading is not substituted with zero. FileFlows v1 does not report failed counts; that chart remains unavailable.

SABnzbd charts only its exact decimal speed protocol with B/K/M/G/T/P units, and uses the existing widget conversion to B/s. Mailcow requires exact non-negative integer API counters, not partial string matches. Suwayomi compact field selection controls the existing GraphQL request; selecting a chart does not widen it. HDHomeRun does not record client addresses, channel names or channel numbers.

**PrometheusMetric:** retains its standard view of manually configured PromQL expressions. The first vector result may change identity between responses, the unit and scale are user-defined, and series labels may contain private metadata. Automatically plotting such arbitrary queries could join different series or imply incorrect units. A reliable future feature would need an explicitly selected stable single series or scalar and defined units, without broadening the queries. No new queries or charts are added.

Global chart controls now apply to opted-in metric observations. Normal widget requests follow the saved cadence while the view is open; no separate background collector or invented samples. The last 24 hours view is limited to observed session data. Live mode retains up to 60 changes and day mode up to 1440 actual observations.
