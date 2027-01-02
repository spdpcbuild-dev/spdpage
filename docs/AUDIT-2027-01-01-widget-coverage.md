# SPDpage 1.0.8-dev — extended widget coverage audit
**EN first / PL below.** Audited source tree `80fced1cf1b25ff08adabd344269d4134b63ff11` (commit `64238660501efa98b9ac79db0420a2802fe5b809`); the subsequent test-only correction `a6e1c404d9696894dbd2ff5b4ea475f29b32cf68` retains this catalog. This is a source inventory, not a live-service contract test. The audited snapshot contains **177** catalog entries, **18** explicit extended types including two aliases and **11** widgets with existing lists. The expansion work is staged separately while the owner deploys and accepts the initial 1.0.8-dev widget batch.

## English

### Scope and acceptance
- Every entry in `src/spdpage/widget-options.json` is accounted for below. The third column is the exact set of declared compact field keys, not a claim that all data are present on every installation. A dash in compact fields means no declared compact field array, not necessarily no view. The endpoint column records literal declared mapping paths only; dynamic/generated/custom proxy mappings are not enumerated there.
- **M** = prepared opt-in live history of audited numeric compact measurements, no extra queries or backfill. **S** = prepared on the separate branch, API contract and isolated tests verified; integration / live acceptance pending. **E** = dedicated extended implementation, confirmed via registration. **L** = existing independent list implementation (already configurable as extended). **P** = user-environment priority candidate; current compact mapping exists but detail contract must be validated. **C** = candidate pending endpoint/response/permissions validation. **U** = existing specialized/list/metric UI, improve rather than duplicate. **D** = deliberately deferred, because an additional useful view cannot be implemented without exposing sensitive data or unsupported scope. **X** = generic or embedded widget with no stable standard API; layout-only improvements or intentional exception.
- Known installed services justify priority, but installation does not prove a widget is currently configured. This public-facing audit intentionally includes no hostnames, addresses, credentials or private deployment inventory; current configured/unused status is unknown for the catalog as a whole. User-requested current UI work covers HBM, qBittorrent, Sonarr/Radarr/Lidarr, Seerr-family, Speedtest, PeaNUT, Netdata and Uptime Kuma. Do not equate others with uninstalled widgets.
- Extend read-only. Only fixed allowlisted mappings/reused proxies; do not permit arbitrary URLs, broad tokens or mutation. Parameterize filters, validate returned shapes, never synthesize missing data or historical values. Keep compact layout unchanged by default, explicit independent detail switches, bounded row count, timestamps/units, actual-vs-estimated power labels, privacy-aware redaction, loading/empty/error states.
- Add contract fixtures, permission/error/malformed-data tests, PL/EN and mobile/light-dark rendering, persistence and existing-layout regressions. Confirm actual endpoint/version and response before marking implemented. A static mapping proves the current request wiring, not that any proposed field/route exists upstream.
- The preparation starts from 1.0.8-dev without changing the version. Do not merge to dev or refresh the published gallery until the owner accepts the initial image; later versioning follows the owner’s decision. Track deferred rows as explicit backlog rather than marking all 177 implemented.

Dedicated registrations: `plex`, `jellyfin`, `emby`, `immich`, `photoprism`, `nextcloud`, `qbittorrent`, `speedtest`, `uptimekuma`, `peanut`, `netdata`, `portainer`, `sonarr`, `radarr`, `lidarr`, `seerr`, and the two runtime aliases `overseerr` and `jellyseerr` (the last two are not separate catalog entries). Existing own-list registrations: `battlenet`, `dozzle`, `gog`, `nintendo`, `psn`, `retroachievements`, `riot`, `rustdesk`, `steam`, `wargaming`, `xbox`. Thus the E table contains 16 distinct catalog entries, not 18.

### Priority source references
Current `src/widgets/<type>/widget.js` static endpoint mappings (dynamic paths handled by existing widget/proxy code):

- **adguard**: `stats`.
- **bazarr**: `movies, episodes`.
- **beszel**: `admins/auth-with-password, collections/_superusers/auth-with-password, collections/systems/records?page=1&perPage=500&sort=%2Bcreated`.
- **caddy**: `reverse_proxy/upstreams`.
- **checkmk**: `domain-types/service/collections/all, domain-types/host/collections/all`.
- **gitea**: `notifications?limit=1, repos/issues/search?type=issues&limit=1, repos/issues/search?type=pulls&limit=1, repos/search?limit=1`.
- **hbm**: `widget/homepage`.
- **homeassistant**: `dynamic / proxy`.
- **jackett**: `indexers`.
- **kavita**: `/`.
- **maintainerr**: `dynamic / proxy`.
- **mikrotik**: `system/resource, ip/dhcp-server/lease?.proplist=address`.
- **netmap**: `monitoring/summary`.
- **prowlarr**: `indexer, indexerstats`.
- **scrutiny**: `summary, settings`.
- **tautulli**: `get_activity`.


### Implementation batches
1. P0: validate and expand the named priority counterparts below using current mappings first, fixtures second; prove additions against actual API contracts before implementing new requests. Preserve existing HBM and monitoring layouts.
2. P1: infrastructure/network and media/download families; common selectable metric-card + bounded table building blocks, no blanket exposure of raw payloads.
3. P2: all remaining domain-specific candidates; verify official API version + scopes and prioritize actionable data over duplicating the upstream application.
4. P3: improve existing list/metric experiences and document X exceptions; no extra framework for widgets with no independent data contract.

### Full catalog

#### Backup, storage & file services

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `backrest` | S | num_success_latest, num_failure_latest, num_success_30, num_plans, num_failure_30, bytes_added_30 | `GetSummaryDashboard` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `cloudflared` | S | status, origin_ip | `cfd_tunnel/{tunnelid}`, `cfd_tunnel/{tunnelid}/connections` | tunnel status/origin status; validate per-connector health and hide origin IP unless opted in |
| `diskstation` | M | uptime, volumeAvailable, resources.cpu, resources.mem | `system_storage`, `system_info`, `utilization` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `duplicati` | S | jobs, stored, lastBackup, nextRun, running, warnings, errors | — | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `filebrowser` | M | available, used, total | `usage` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `hbm` | M | passed, warning, failed, alarms, hosts, queued, schedules | `widget/homepage` | existing outcome/host/queue/schedule totals; verify current summary, last runs by host/category and next scheduled runs; no backup/restore commands |
| `kopia` | S | status, size, lastrun, nextrun | `api/v1/sources` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `openmediavault` | M | running, stopped, total, passed, failed, downloading | — | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `proxmoxbackupserver` | S | datastore_usage, failed_tasks_24h, cpu_usage, memory_usage | `status/datastore-usage`, `nodes/localhost/tasks`, `nodes/localhost/status` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `qnap` | M | cpuUsage, memUsage, systemTempC, poolUsage, volumeUsage | — | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `scrutiny` | S | passed, failed, unknown | `summary`, `settings` | device health summary; verify per-device SMART metrics, temperature and model; no serial numbers by default |
| `syncthing` | M | connected, synced, errors, storage | `system/connections`, `db/completion`, `system/error` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `truenas` | S | load, uptime, alerts | `alert/list`, `system/info`, `pool`, `pool/dataset` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `unifi_drive` | M | total, used, available, status | `v2/storage` | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `unraid` | M | cpu, memoryPercent, memoryAvailable, memoryUsed, notifications, arrayFree, arrayUsedSpace, arrayUsedPercent, status, pool1UsedSpace, pool1FreeSpace, pool1UsedPercent, pool2UsedSpace, pool2FreeSpace, pool2UsedPercent, pool3UsedSpace, pool3FreeSpace, pool3UsedPercent, pool4UsedSpace, pool4FreeSpace, pool4UsedPercent | — | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |
| `urbackup` | S | ok, errored, noRecent, totalUsed | — | Jobs, outcomes, timings, disk/share capacity, recent failures; no restore/delete controls. |

#### Host, container & infrastructure monitoring

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `apcups` | S | status, load, bcharge, timeleft | — | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `arcane` | M | running, stopped, total, images, images_used, images_unused, image_updates | `environments/{env}/containers/counts`, `environments/{env}/images/counts`, `environments/{env}/image-updates/summary`, `agents/{env}/containers/counts`, `agents/{env}/images/counts`, `agents/{env}/images/updates/summary` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `argocd` | M | apps, synced, outOfSync, healthy, progressing, degraded, suspended, missing | `applications` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `beszel` | S | systems, up, name, status, updated, cpu, memory, disk, network, temp, load, gpu, uptime, services, updates, battery, agent | `admins/auth-with-password`, `collections/_superusers/auth-with-password`, `collections/systems/records?page=1&perPage=500&sort=%2Bcreated` | system status/CPU/RAM/disk/network/temperature from configured systems; multi-host selection; validate optional history API |
| `checkmk` | S | serviceErrors, hostErrors | `domain-types/service/collections/all`, `domain-types/host/collections/all` | host/service collections with filters, problem states, per-host counts; do not broaden permissions |
| `dockhand` | S | running, stopped, paused, total, cpu, memory, images, volumes, events_today, pending_updates, stacks | `dashboard/stats` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `dozzle` | L | running, stopped, unhealthy, updates, total | — | Reuse existing list architecture; do not duplicate the view. |
| `glances` | S | — | — | expose existing selectable metric subviews instead of duplicate architecture; optional multi-metric layout |
| `grafana` | S | dashboards, datasources, totalalerts, alertstriggered | `alerts`, `alertmanager/alertmanager/api/v2/alerts`, `alertmanager/grafana/api/v2/alerts`, `admin/stats` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `healthchecks` | M | status, last_ping | `checks` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `komodo` | S | total, running, stopped, unhealthy, unknown, down, servers, stacks, containers | `containers`, `stacks`, `servers` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `netdata` | E | warnings, criticals, cpu, ram | `info` | Maintain, regress, and add fields only when source is verified. |
| `netmap` | S | total, online, offline, unhealthy, paused, latency | `monitoring/summary` | total/online/offline/paused/unhealthy/latency; verify bounded device list and name/IP redaction |
| `peanut` | E | input_voltage, output_voltage, ups_load, ups_realpower, battery_charge, ups_status | `devices` | Maintain, regress, and add fields only when source is verified. |
| `portainer` | E | running, stopped, total | `summary`, `endpoints/{env}/docker/containers/json`, `kubernetes/{env}/applications/count`, `kubernetes/{env}/services/count`, `kubernetes/{env}/namespaces/count` | Maintain, regress, and add fields only when source is verified. |
| `prometheus` | M | targets_up, targets_down, targets_total | `targets?state=active` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `prometheusmetric` | X | — | `query` | user-configured PromQL expression; more panels only from explicitly configured queries |
| `proxmox` | M | vms, lxc, resources.cpu, resources.mem | `cluster/resources` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `pterodactyl` | S | nodes, servers | `nodes?include=servers` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `pulse` | S | nodes, vms, lxcs | `api/resources`, `api/state/summary` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `uptimekuma` | E | up, down, pending, maintenance, unknown, uptime, incident | `status-page`, `status-page/heartbeat` | Maintain, regress, and add fields only when source is verified. |
| `uptimerobot` | S | status, uptime, lastDown, downDuration, sitesUp, sitesDown | `getMonitors` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `watchtower` | M | containers_scanned, containers_updated, containers_failed | `v1/metrics` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `whatsupdocker` | S | monitoring, updates | `api/containers` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |
| `zabbix` | M | unclassified, information, warning, average, high, disaster | `trigger.get` | Selectable hosts/services, health, resource utilization and capped event history; prefer returned metrics to speculative charts. |

#### Networking, DNS, access & security

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `adguard` | S | queries, blocked, filtered, latency | `stats` | current stats payload; volume, blocking and latency breakdown; opt-in aggregate charts, no individual DNS query names |
| `authentik` | S | users, loginsLast24H, failedLoginsLast24H, authorizationsLast24H | `core/users/?page_size=1`, `events/events/per_month/?action=login`, `events/events/per_month/?action=login_failed`, `events/events/volume/?actions=login&actions=login_failed&actions=authorize_application&history_days=1` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `caddy` | S | upstreams, requests, requests_failed | `reverse_proxy/upstreams` | upstream state, request/failure counters; use current mappings and verify per-route metrics before exposing |
| `crowdsec` | S | alerts, bans | `alerts?limit=500&since=24h&with_decisions=false&include_capi=false`, `alerts?decision_type=ban&include_capi=false&has_active_decision=1&with_decisions=false` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `fritzbox` | M | connectionStatus, uptime, maxDown, maxUp, down, up, received, sent, externalIPAddress, externalIPv6Address, externalIPv6Prefix | — | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `gluetun` | S | public_ip, region, country, port_forwarded | `publicip/ip`, `openvpn/portforwarded`, `portforward` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `headscale` | S | name, address, last_seen, status | `node` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `mikrotik` | S | uptime, cpuLoad, memoryUsed, numberOfLeases | `system/resource`, `ip/dhcp-server/lease?.proplist=address` | uptime/CPU/RAM/DHCP count; verify interface counters and read-only RouterOS privileges before extension |
| `netalertx` | S | total, connected, new_devices, down_alerts | `php/server/devices.php?action=getDevicesTotals`, `devices/totals` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `netbird` | S | online, users, login_expired | `peers`, `users` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `nextdns` | S | — | `analytics/status` | analytics status mapping only; other analytics call requires endpoint and permission validation |
| `npm` | S | enabled, disabled, total | `nginx/proxy-hosts` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `omada` | M | connectedAp, activeUser, alerts, connectedGateways, connectedSwitches | `api/info` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `openwrt` | U | — | — | existing interface/system methods; aggregate selected methods safely, no RPC writes |
| `opnsense` | M | cpu, memory, wanUpload, wanDownload | `diagnostics/activity/getActivity`, `diagnostics/traffic/interface` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `pangolin` | S | sites, resources, targets, traffic, in, out | `org/{org}/sites`, `org/{org}/resources?pageSize=200` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `pfsense` | M | load, memory, temp, wanStatus, wanIP, disk | `v1/status/system`, `v1/status/interface`, `v2/status/system`, `v2/status/interfaces?limit=0&offset=0` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `pihole` | S | queries, blocked, blocked_percent, gravity | — | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `rustdesk` | L | online, offline, devices, relay | — | Reuse existing list architecture; do not duplicate the view. |
| `strelaysrv` | M | numActiveSessions, numConnections, dataRelayed, transferRate | `status` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `swagdashboard` | D | proxied, auth, outdated, banned | — | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `tailscale` | S | address, last_seen, expires, user, hostname, name, client_version, os, created, authorized, is_external, update_available, tags | `device` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `technitium` | S | totalQueries, totalNoError, totalServerFailure, totalNxDomain, totalRefused, totalAuthoritative, totalRecursive, totalCached, totalBlocked, totalDropped, totalClients | `dashboard/stats/get` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `traefik` | S | routers, services, middleware | `overview` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `unifi` | S | uptime, wan, lan, lan_users, lan_devices, wlan, wlan_users, wlan_devices | `stat/sites` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |
| `wgeasy` | S | connected, enabled, disabled, total | `wireguard/client`, `client` | Status, throughput, interface/device summary and errors; redact addresses/identities by default, do not expose credentials or logs containing secrets. |

#### Download and media automation

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `autobrr` | M | approvedPushes, rejectedPushes, filters, indexers | `release/stats`, `filters`, `release/indexers` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `bazarr` | S | missingEpisodes, missingMovies | `movies`, `episodes` | missing subtitle totals; request bounded wanted-title/language rows only after verifying unprojected response |
| `deluge` | M | leech, download, seed, upload | — | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `develancacheui` | M | cachehitbytes, cachemissbytes | `DownloadStats/GetTotalDownloadStats` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `downloadstation` | M | leech, download, seed, upload | `list` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `fileflows` | M | queue, processing, processed, time | `api/status`, `webhook/fenrus` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `flood` | M | leech, download, seed, upload | `torrents` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `jackett` | S | configured, errored | `indexers` | indexer list and health/error status if present; never expose keys or tracker credentials |
| `jdownloader` | M | downloadCount, downloadTotalBytes, downloadBytesRemaining, downloadSpeed | `/` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `lidarr` | E | wanted, missing, queued, artists | `artist`, `wanted/missing`, `queue/status`, `calendar` | Maintain, regress, and add fields only when source is verified. |
| `maintainerr` | S | itemsHandled, episodesHandled, moviesHandled, showsHandled, seasonsHandled, reclaimable, movieReclaimable, showReclaimable, totalCapacity | — | handled/reclaimable totals; verify item and rule summary available read-only, no deletion/cleanup controls |
| `medusa` | M | wanted, queued, series | `?cmd=shows.stats`, `?cmd=future` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `mylar` | M | series, issues, wanted | `getIndex`, `seriesjsonListing`, `getWanted` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `nzbget` | M | rate, remaining, downloaded | `status` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `prowlarr` | S | numberOfGrabs, numberOfQueries, numberOfFailGrabs, numberOfFailQueries | `indexer`, `indexerstats` | queries/grabs/failures; validate per-indexer statistics and bounded history without search terms |
| `pyload` | M | speed, active, queue, total | `statusServer` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `qbittorrent` | E | leech, complete, seed, download, upload | `torrents/info` | Maintain, regress, and add fields only when source is verified. |
| `qui` | M | leech, download, seed, upload, total, errored, ratio, freeSpace | `instances/{instance}/torrents?limit=1`, `torrents/cross-instance?limit=1` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `radarr` | E | wanted, missing, queued, movies | `movie`, `queue/status`, `queue/details`, `calendar` | Maintain, regress, and add fields only when source is verified. |
| `readarr` | M | wanted, queued, books | `book`, `queue/status`, `wanted/missing`, `calendar` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `rutorrent` | M | active, upload, download | — | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `sabnzbd` | M | rate, queue, timeleft | `queue` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `slskd` | M | slskStatus, updateStatus, downloads, uploads, sharedFiles | `application`, `transfers/downloads`, `transfers/uploads` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `sonarr` | E | wanted, missing, queued, series | `series`, `queue`, `wanted/missing`, `queue/details`, `calendar` | Maintain, regress, and add fields only when source is verified. |
| `sportarr` | M | wanted, queued, leagues | `wanted/missing`, `queue`, `leagues` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `tdarr` | M | queue, processed, errored, saved | — | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `transmission` | M | leech, download, seed, upload | — | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |
| `unmanic` | M | active_workers, total_workers, records_total | `workers/status`, `pending/tasks` | Queue, progress, ETA, error/paused state, recent completions when returned; bounded list length and user opt-in for item titles. |

#### Libraries, streams & media requests

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `atsumeru` | M | series, archives, chapters, categories | `info` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `audiobookshelf` | S | podcasts, podcastsDuration, books, booksDuration | `libraries` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `booklore` | M | libraries, books, reading, finished | — | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `bookorbit` | M | books, authors, series, storage, reading, finished | — | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `calibreweb` | M | books, authors, categories, series | `opds/stats` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `channelsdvrserver` | M | shows, recordings, scheduled, passes | `dvr` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `dispatcharr` | M | channels, streams | `api/accounts/token/`, `api/channels/channels/`, `proxy/ts/status` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `emby` | E | movies, series, episodes, songs | `Sessions`, `Items/Counts`, `Sessions/{sessionId}/Playing/Unpause`, `Sessions/{sessionId}/Playing/Pause` | Maintain, regress, and add fields only when source is verified. |
| `hdhomerun` | M | channels, hd, tunerCount, channelNumber, channelNetwork, signalStrength, signalQuality, symbolQuality, networkRate, clientIP | `lineup.json`, `status.json` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `immich` | E | users, photos, videos, storage | `server-info/version`, `server-info/statistics`, `server-info/stats`, `server/version`, `server/statistics` | Maintain, regress, and add fields only when source is verified. |
| `jellyfin` | E | movies, series, episodes, songs, albums | `emby/Sessions?api_key={key}`, `emby/Items/Counts?api_key={key}`, `emby/Sessions/{sessionId}/Playing/Unpause?api_key={key}`, `emby/Sessions/{sessionId}/Playing/Pause?api_key={key}`, `Sessions`, `Items/Counts`, `Sessions/{sessionId}/Playing/Unpause`, `Sessions/{sessionId}/Playing/Pause` | Maintain, regress, and add fields only when source is verified. |
| `jellystat` | S | songs, movies, episodes, other | `stats/getViewsByLibraryType` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `kavita` | S | seriesCount, totalFiles | `/` | series/file totals; verify library-level read-only listing, cover/progress only opt-in |
| `komga` | S | libraries, series, books | `libraries`, `series`, `series/list`, `books`, `books/list` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `navidrome` | S | — | `getNowPlaying` | now playing payload; cap streams, display progress only if field present; catalog counts need validation |
| `ombi` | M | pending, approved, available | `Request/count` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `photoprism` | E | albums, photos, videos, people, favorites, review, places, countries, live, folders, archived | — | Maintain, regress, and add fields only when source is verified. |
| `plex` | E | streams, albums, movies, tv | `/` | Maintain, regress, and add fields only when source is verified. |
| `romm` | S | platforms, totalRoms, saves, states, screenshots, totalfilesize | `stats` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `seerr` | E | pending, approved, available, completed, processing, issues | `request/count`, `issue/count` | Maintain, regress, and add fields only when source is verified. |
| `stash` | D | scenes, scenesPlayed, playCount, playDuration, sceneSize, sceneDuration, images, imageSize, galleries, performers, studios, movies, tags, oCount | `graphql` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `suwayomi` | M | download, nondownload, read, unread, downloadedread, downloadedunread, nondownloadedread, nondownloadedunread | — | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `tautulli` | S | — | `get_activity` | current activity streams from get_activity; selectable stream properties, transcode and quality; validate history route separately |
| `tracearr` | M | streams, transcodes, directplay, bitrate | `streams` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `tubearchivist` | M | downloads, videos, channels, playlists | `stats/download`, `stats/video`, `stats/channel`, `stats/playlist` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `xteve` | M | streams_all, streams_active, streams_xepg | — | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |
| `yourspotify` | M | songs, time, artists | `songs_per`, `time_per`, `different_artists_per` | Selectable counts, activity, active streams, progress and recent items when returned; hide usernames/titles where appropriate. |

#### Automation, sensors, power & printing

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `esphome` | M | total, online, offline, offline_alt, unknown | — | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `evcc` | M | pv_power, grid_power, home_power, charge_power | `state` | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `frigate` | S | cameras, uptime, version | — | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `homeassistant` | S | people_home, lights_on, switches_on | — | domain/entity state summaries; explicit entity selection; no person tracking or control actions |
| `homebridge` | S | updates, child_bridges | `/` | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `moonraker` | S | printer_state, print_status, print_progress, layers | `print_stats`, `display_status`, `webhooks` | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `octoprint` | M | printer_state, temp_tool, temp_bed, job_completion | `printer`, `job` | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `opendtu` | S | yieldDay, relativePower, absolutePower, limit | — | Device/state rows, live telemetry, alerts and sampled charts with timestamps; no remote switching or printer control. |
| `spoolman` | S | — | `spool` | existing spool mapping; bounded remaining-weight/material rows where returned |

#### Development, projects & messaging

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `azuredevops` | M | result, status, totalPrs, myPrs, approved | `git/repositories/{repositoryId}/pullrequests`, `build/Builds?branchName={branchName}&definitions={definitionId}` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `gitea` | S | repositories, notifications, issues, pulls | `notifications?limit=1`, `repos/issues/search?type=issues&limit=1`, `repos/issues/search?type=pulls&limit=1`, `repos/search?limit=1` | repository/issue/PR/notification summaries; recent items after response and scope validation |
| `gitlab` | M | groups, issues, merges, projects | `users/{user_id}/associations_count` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `gotify` | S | apps, clients, messages | `application`, `client`, `message` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `karakeep` | M | bookmarks, favorites, archived, highlights, lists, tags | `users/me/stats` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `linkwarden` | M | links, collections, tags | `collections`, `tags` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `mailcow` | M | domains, mailboxes, mails, storage | `domain/all` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `ntfy` | D | title, message, priority, lastReceived, tags | `{topic}/json?poll=1&since=latest` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `trilium` | M | version, notesCount, dbSize | `metrics?format=json` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |
| `vikunja` | M | projects, tasks7d, tasksOverdue, tasksInProgress | `projects`, `tasks/all?filter=done%3Dfalse&sort_by=due_date`, `tasks?filter=done%3Dfalse&sort_by=due_date` | Repository/build/issue status, workload counts, recent records and filters where supported; no merge/submit/send/write operations. |

#### Games & social

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `battlenet` | L | level, itemLevel, achievements, mythic, paragon, rift, elites, monsters, heroes, season, acts, league, matches, seasonMatches, points | — | Reuse existing list architecture; do not duplicate the view. |
| `gamedig` | M | status, name, map, currentPlayers, players, maxPlayers, bots, ping | — | Selectable stats, rankings, recent activity and bounded game/friend lists; no scraping private profiles or sensitive account details. |
| `gog` | L | games, played, achievements | — | Reuse existing list architecture; do not duplicate the view. |
| `mastodon` | M | user_count, status_count, domain_count | `instance` | Selectable stats, rankings, recent activity and bounded game/friend lists; no scraping private profiles or sensitive account details. |
| `minecraft` | M | players, version, status, latency | — | Selectable stats, rankings, recent activity and bounded game/friend lists; no scraping private profiles or sensitive account details. |
| `nintendo` | L | played, first, since | — | Reuse existing list architecture; do not duplicate the view. |
| `psn` | L | level, progress, platinum, gold, silver, bronze, trophies, plus, friends | — | Reuse existing list architecture; do not duplicate the view. |
| `retroachievements` | L | points, rank, mastered, beaten, softcore, truePoints | — | Reuse existing list architecture; do not duplicate the view. |
| `riot` | L | rank, lp, winRate, level, matches, flex | — | Reuse existing list architecture; do not duplicate the view. |
| `steam` | L | level, progress, games, played, lately, friends | — | Reuse existing list architecture; do not duplicate the view. |
| `wargaming` | L | battles, wins, damage, rating, frags, survived | — | Reuse existing list architecture; do not duplicate the view. |
| `xbox` | L | score, achievements, games, friendsOnline | — | Reuse existing list architecture; do not duplicate the view. |

#### Finance, household & knowledge

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `coinmarketcap` | S | — | `v1/cryptocurrency/quotes/latest` | existing quote mapping; selected symbols, aggregate comparison; no order/trade integration |
| `firefly` | D | networth, budget | `v1/summary/basic`, `v1/available-budgets` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `ghostfolio` | M | gross_percent_today, gross_percent_1y, gross_percent_max, net_worth | `v2/portfolio/performance?range=1d`, `v2/portfolio/performance?range=1y`, `v2/portfolio/performance?range=max`, `v1/user` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `homebox` | M | items, totalWithWarranty, locations, labels, users, totalValue | — | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `lubelogger` | M | vehicles, serviceRecords, reminders | `vehicle/info` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `mealie` | M | recipes, users, categories, tags | `groups/statistics`, `households/statistics` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `paperlessngx` | S | total, inbox | `statistics/?format=json` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `plantit` | M | events, plants, photos, species | `stats` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `sparkyfitness` | M | eaten, burned, remaining, steps | `api/dashboard/stats` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `stocks` | S | — | `v1/quote`, `v1/stock/market-status` | existing quotes/status; configurable capped watchlist; historical data requires provider validation |
| `tandoor` | M | users, recipes, keywords | `space`, `keyword` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |
| `wallos` | M | activeSubscriptions, nextRenewingSubscription, previousMonthlyCost, thisMonthlyCost, nextMonthlyCost | `subscriptions/get_monthly_cost.php`, `subscriptions/get_subscriptions.php` | Opt-in aggregates, trends, due dates or bounded lists if permitted; never show financial/personal item data without clear choice. |

#### Utilities, custom data & content

| Widget | Status | Existing compact field keys | Existing static endpoints | Detail proposal / validation target |
|---|---|---|---|---|
| `calendar` | U | — | — | already calendar/list based; display configured events/range only, do not expose new private calendars |
| `changedetectionio` | S | diffsDetected, totalObserved | `watch` | Enrich existing payload or configuration only, with bounded lists and explicit privacy controls; no arbitrary server-side endpoints. |
| `customapi` | X | — | — | the user already defines mappings; allow layout and bounded rows only, not automatic endpoint discovery |
| `feed` | U | — | — | already list-oriented; capped rows and age filters from existing feed, no full-content mirroring |
| `freshrss` | M | subscriptions, unread | `/` | Enrich existing payload or configuration only, with bounded lists and explicit privacy controls; no arbitrary server-side endpoints. |
| `gatus` | M | up, down, uptime | `api/v1/endpoints/statuses` | Enrich existing payload or configuration only, with bounded lists and explicit privacy controls; no arbitrary server-side endpoints. |
| `iframe` | X | — | — | already embeds arbitrary content, no data contract; no extended reader |
| `miniflux` | S | unread, read | `feeds/counters` | Enrich existing payload or configuration only, with bounded lists and explicit privacy controls; no arbitrary server-side endpoints. |
| `mjpeg` | X | — | — | camera embed, not a stats API; no extended reader or recording |
| `myspeed` | M | ping, download, upload | `speedtests?limit=1` | Enrich existing payload or configuration only, with bounded lists and explicit privacy controls; no arbitrary server-side endpoints. |
| `nextcloud` | E | cpuload, memoryusage, freespace, activeusers, numfiles, numshares, users, activenow, sharelinks, openlinks, dbsize, newversion, appupdates | `ocs/v2.php/apps/serverinfo/api/v1/info?format=json`, `ocs/v2.php/apps/serverinfo/api/v1/info?format=json&skipApps=false&skipUpdate=false` | Maintain, regress, and add fields only when source is verified. |
| `speedtest` | E | download, upload, ping | `speedtest/latest`, `v1/results/latest` | Maintain, regress, and add fields only when source is verified. |


## Polski

**D** = świadomie odłożony: dodatkowy użyteczny widok wymagałby ujawnienia wrażliwych danych lub nieweryfikowalnego zakresu.

### Zakres i kryteria odbioru
- Uwzględniono wszystkie **177** wpisy katalogu. Klucze pól w tabeli pochodzą z rzeczywistej konfiguracji kompaktowej; brak zadeklarowanego pola nie oznacza braku widoku. Kolumna endpointów obejmuje wyłącznie statyczne mapowania; dynamiczne i niestandardowe proxy nie są w niej rozwijane. W kodzie jest **18** typów rozszerzonych (w tym aliasy) i **11** widgetów z własną listą.
- **E** = rozszerzenie zarejestrowane w kodzie. **L** = własna lista (już obsługiwany tryb rozszerzony). **P** = priorytet użytkownika; istniejące mapowanie kompaktowe, szczegóły wymagają weryfikacji. **C** = kandydat wymagający potwierdzenia endpointu, odpowiedzi i uprawnień. **U** = istniejący specjalny widok/lista/metryki, rozwijać bez dublowania. **X** = dowolne dane/osadzenie bez typowego kontraktu API; tylko układ lub świadomy wyjątek.
- Instalacja aplikacji nie potwierdza konfiguracji widgetu. W audycie publicznym celowo brak nazw hostów, adresów, kluczy i prywatnej inwentaryzacji. Stan używany/nieużywany dla całego katalogu nie jest potwierdzony. Dotychczasowe poprawki obejmują HBM, qBittorrent, Sonarr/Radarr/Lidarr, odmiany Seerr, Speedtest, PeaNUT, Netdata oraz Uptime Kuma.
- Tylko odczyt; stałe dozwolone mapowania, aktualne proxy, walidacja odpowiedzi i parametrów. Bez dowolnego dostępu do URL i operacji zapisu. Brak danych nie może tworzyć fikcyjnych wartości/historii. Domyślne kompaktowe widoki bez zmian, niezależne przełączniki szczegółów, limit wierszy, jednostki, znaczniki czasu, rozróżnienie mocy mierzonej i szacowanej, anonimizacja, stany ładowania/braku/błędu.
- Testy kontraktów na danych przykładowych, uprawnień i błędów, oba języki, telefon/desktop, motywy jasny/ciemny, zachowanie konfiguracji i regresja układu. Przed potwierdzeniem wdrożenia weryfikować API i rzeczywiste odpowiedzi.
- Wersja pozostaje 1.0.8-dev; obraz dopiero po CI integracji. Nie oznaczać wszystkich 177 widgetów jako rozszerzonych przed zakończeniem prac.

Jawne rejestracje rozszerzeń: `plex`, `jellyfin`, `emby`, `immich`, `photoprism`, `nextcloud`, `qbittorrent`, `speedtest`, `uptimekuma`, `peanut`, `netdata`, `portainer`, `sonarr`, `radarr`, `lidarr`, `seerr` oraz aliasy uruchomieniowe `overseerr` i `jellyseerr` (dwa ostatnie nie stanowią osobnych wpisów w katalogu). Własne listy: `battlenet`, `dozzle`, `gog`, `nintendo`, `psn`, `retroachievements`, `riot`, `rustdesk`, `steam`, `wargaming`, `xbox`. Dlatego stan E obejmuje 16 odrębnych wpisów katalogowych.

### Priorytetowe mapowania źródłowe

- **adguard**: `stats`.
- **bazarr**: `movies, episodes`.
- **beszel**: `admins/auth-with-password, collections/_superusers/auth-with-password, collections/systems/records?page=1&perPage=500&sort=%2Bcreated`.
- **caddy**: `reverse_proxy/upstreams`.
- **checkmk**: `domain-types/service/collections/all, domain-types/host/collections/all`.
- **gitea**: `notifications?limit=1, repos/issues/search?type=issues&limit=1, repos/issues/search?type=pulls&limit=1, repos/search?limit=1`.
- **hbm**: `widget/homepage`.
- **homeassistant**: `dynamic / proxy`.
- **jackett**: `indexers`.
- **kavita**: `/`.
- **maintainerr**: `dynamic / proxy`.
- **mikrotik**: `system/resource, ip/dhcp-server/lease?.proplist=address`.
- **netmap**: `monitoring/summary`.
- **prowlarr**: `indexer, indexerstats`.
- **scrutiny**: `summary, settings`.
- **tautulli**: `get_activity`.

### Partie wdrożeniowe
1. P0: priorytetowe aplikacje, najpierw aktualne mapowania i testy ich odpowiedzi, nowe zapytania dopiero po potwierdzeniu kontraktu.
2. P1: infrastruktura/sieć i media/pobieranie, wspólne kafelki metryk i ograniczone tabele; bez eksponowania surowych danych.
3. P2: pozostali kandydaci według domen; zweryfikować wersję i uprawnienia, wybierać użyteczne dane zamiast kopiować całą aplikację.
4. P3: rozwój istniejących list/specjalnych metryk oraz udokumentowanie wyjątków X.

### Pełny katalog

#### Kopie zapasowe, dyski i pliki

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `backrest` | S | num_success_latest, num_failure_latest, num_success_30, num_plans, num_failure_30, bytes_added_30 | `GetSummaryDashboard` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `cloudflared` | S | status, origin_ip | `cfd_tunnel/{tunnelid}`, `cfd_tunnel/{tunnelid}/connections` | stan tunelu/origin; zweryfikuj stan konektorów, ukryj adres origin bez zgody |
| `diskstation` | M | uptime, volumeAvailable, resources.cpu, resources.mem | `system_storage`, `system_info`, `utilization` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `duplicati` | S | jobs, stored, lastBackup, nextRun, running, warnings, errors | — | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `filebrowser` | M | available, used, total | `usage` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `hbm` | M | passed, warning, failed, alarms, hosts, queued, schedules | `widget/homepage` | wyniki/hosty/kolejka/harmonogram; zweryfikuj aktualne podsumowanie, ostatnie zadania per host/kategoria, następne terminy; bez uruchamiania backupu/restore |
| `kopia` | S | status, size, lastrun, nextrun | `api/v1/sources` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `openmediavault` | M | running, stopped, total, passed, failed, downloading | — | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `proxmoxbackupserver` | S | datastore_usage, failed_tasks_24h, cpu_usage, memory_usage | `status/datastore-usage`, `nodes/localhost/tasks`, `nodes/localhost/status` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `qnap` | M | cpuUsage, memUsage, systemTempC, poolUsage, volumeUsage | — | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `scrutiny` | S | passed, failed, unknown | `summary`, `settings` | podsumowanie kondycji dysków; zweryfikuj SMART, temperaturę, model; domyślnie bez numerów seryjnych |
| `syncthing` | M | connected, synced, errors, storage | `system/connections`, `db/completion`, `system/error` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `truenas` | S | load, uptime, alerts | `alert/list`, `system/info`, `pool`, `pool/dataset` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `unifi_drive` | M | total, used, available, status | `v2/storage` | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `unraid` | M | cpu, memoryPercent, memoryAvailable, memoryUsed, notifications, arrayFree, arrayUsedSpace, arrayUsedPercent, status, pool1UsedSpace, pool1FreeSpace, pool1UsedPercent, pool2UsedSpace, pool2FreeSpace, pool2UsedPercent, pool3UsedSpace, pool3FreeSpace, pool3UsedPercent, pool4UsedSpace, pool4FreeSpace, pool4UsedPercent | — | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |
| `urbackup` | S | ok, errored, noRecent, totalUsed | — | Zadania, wyniki, czasy, pojemność dysków i udziałów, ostatnie błędy; bez przywracania/usuwania. |

#### Monitoring hostów, kontenerów i infrastruktury

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `apcups` | S | status, load, bcharge, timeleft | — | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `arcane` | M | running, stopped, total, images, images_used, images_unused, image_updates | `environments/{env}/containers/counts`, `environments/{env}/images/counts`, `environments/{env}/image-updates/summary`, `agents/{env}/containers/counts`, `agents/{env}/images/counts`, `agents/{env}/images/updates/summary` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `argocd` | M | apps, synced, outOfSync, healthy, progressing, degraded, suspended, missing | `applications` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `beszel` | S | systems, up, name, status, updated, cpu, memory, disk, network, temp, load, gpu, uptime, services, updates, battery, agent | `admins/auth-with-password`, `collections/_superusers/auth-with-password`, `collections/systems/records?page=1&perPage=500&sort=%2Bcreated` | stan/CPU/RAM/dysk/sieć/temperatura z systemów; wielokrotny wybór hostów; weryfikacja opcjonalnego API historii |
| `checkmk` | S | serviceErrors, hostErrors | `domain-types/service/collections/all`, `domain-types/host/collections/all` | kolekcje hostów/usług z filtrami, stany problemów, liczniki per host; bez rozszerzania uprawnień |
| `dockhand` | S | running, stopped, paused, total, cpu, memory, images, volumes, events_today, pending_updates, stacks | `dashboard/stats` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `dozzle` | L | running, stopped, unhealthy, updates, total | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `glances` | S | — | — | udostępnij istniejące podwidoki metryk zamiast dublowania architektury; opcjonalny układ wielu metryk |
| `grafana` | S | dashboards, datasources, totalalerts, alertstriggered | `alerts`, `alertmanager/alertmanager/api/v2/alerts`, `alertmanager/grafana/api/v2/alerts`, `admin/stats` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `healthchecks` | M | status, last_ping | `checks` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `komodo` | S | total, running, stopped, unhealthy, unknown, down, servers, stacks, containers | `containers`, `stacks`, `servers` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `netdata` | E | warnings, criticals, cpu, ram | `info` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `netmap` | S | total, online, offline, unhealthy, paused, latency | `monitoring/summary` | liczniki urządzeń, stany/opóźnienia; zweryfikuj ograniczoną listę i anonimizację nazw/IP |
| `peanut` | E | input_voltage, output_voltage, ups_load, ups_realpower, battery_charge, ups_status | `devices` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `portainer` | E | running, stopped, total | `summary`, `endpoints/{env}/docker/containers/json`, `kubernetes/{env}/applications/count`, `kubernetes/{env}/services/count`, `kubernetes/{env}/namespaces/count` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `prometheus` | M | targets_up, targets_down, targets_total | `targets?state=active` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `prometheusmetric` | X | — | `query` | wyrażenie PromQL konfigurowane ręcznie; dodatkowe panele tylko dla jawnych zapytań |
| `proxmox` | M | vms, lxc, resources.cpu, resources.mem | `cluster/resources` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `pterodactyl` | S | nodes, servers | `nodes?include=servers` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `pulse` | S | nodes, vms, lxcs | `api/resources`, `api/state/summary` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `uptimekuma` | E | up, down, pending, maintenance, unknown, uptime, incident | `status-page`, `status-page/heartbeat` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `uptimerobot` | S | status, uptime, lastDown, downDuration, sitesUp, sitesDown | `getMonitors` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `watchtower` | M | containers_scanned, containers_updated, containers_failed | `v1/metrics` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `whatsupdocker` | S | monitoring, updates | `api/containers` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |
| `zabbix` | M | unclassified, information, warning, average, high, disaster | `trigger.get` | Wybieralne hosty/usługi, stan, zasoby i ograniczona historia; tylko rzeczywiste dane do wykresów. |

#### Sieć, DNS, dostęp i bezpieczeństwo

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `adguard` | S | queries, blocked, filtered, latency | `stats` | bieżące statystyki: liczba zapytań, blokady, opóźnienie; opcjonalne agregaty, bez nazw pojedynczych zapytań |
| `authentik` | S | users, loginsLast24H, failedLoginsLast24H, authorizationsLast24H | `core/users/?page_size=1`, `events/events/per_month/?action=login`, `events/events/per_month/?action=login_failed`, `events/events/volume/?actions=login&actions=login_failed&actions=authorize_application&history_days=1` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `caddy` | S | upstreams, requests, requests_failed | `reverse_proxy/upstreams` | stan upstreamów, liczniki żądań/błędów; użyj istniejących mapowań, zweryfikuj metryki per reguła |
| `crowdsec` | S | alerts, bans | `alerts?limit=500&since=24h&with_decisions=false&include_capi=false`, `alerts?decision_type=ban&include_capi=false&has_active_decision=1&with_decisions=false` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `fritzbox` | M | connectionStatus, uptime, maxDown, maxUp, down, up, received, sent, externalIPAddress, externalIPv6Address, externalIPv6Prefix | — | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `gluetun` | S | public_ip, region, country, port_forwarded | `publicip/ip`, `openvpn/portforwarded`, `portforward` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `headscale` | S | name, address, last_seen, status | `node` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `mikrotik` | S | uptime, cpuLoad, memoryUsed, numberOfLeases | `system/resource`, `ip/dhcp-server/lease?.proplist=address` | uptime/CPU/RAM/liczba dzierżaw; zweryfikuj liczniki interfejsów i uprawnienia RouterOS tylko do odczytu |
| `netalertx` | S | total, connected, new_devices, down_alerts | `php/server/devices.php?action=getDevicesTotals`, `devices/totals` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `netbird` | S | online, users, login_expired | `peers`, `users` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `nextdns` | S | — | `analytics/status` | mapowanie statusu analityki; inne dane analityczne wymagają weryfikacji endpointu i uprawnień |
| `npm` | S | enabled, disabled, total | `nginx/proxy-hosts` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `omada` | M | connectedAp, activeUser, alerts, connectedGateways, connectedSwitches | `api/info` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `openwrt` | U | — | — | istniejące metody interfejsu/systemu; bezpieczna agregacja wybranych metod, bez zapisu RPC |
| `opnsense` | M | cpu, memory, wanUpload, wanDownload | `diagnostics/activity/getActivity`, `diagnostics/traffic/interface` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `pangolin` | S | sites, resources, targets, traffic, in, out | `org/{org}/sites`, `org/{org}/resources?pageSize=200` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `pfsense` | M | load, memory, temp, wanStatus, wanIP, disk | `v1/status/system`, `v1/status/interface`, `v2/status/system`, `v2/status/interfaces?limit=0&offset=0` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `pihole` | S | queries, blocked, blocked_percent, gravity | — | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `rustdesk` | L | online, offline, devices, relay | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `strelaysrv` | M | numActiveSessions, numConnections, dataRelayed, transferRate | `status` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `swagdashboard` | D | proxied, auth, outdated, banned | — | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `tailscale` | S | address, last_seen, expires, user, hostname, name, client_version, os, created, authorized, is_external, update_available, tags | `device` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `technitium` | S | totalQueries, totalNoError, totalServerFailure, totalNxDomain, totalRefused, totalAuthoritative, totalRecursive, totalCached, totalBlocked, totalDropped, totalClients | `dashboard/stats/get` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `traefik` | S | routers, services, middleware | `overview` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `unifi` | S | uptime, wan, lan, lan_users, lan_devices, wlan, wlan_users, wlan_devices | `stat/sites` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |
| `wgeasy` | S | connected, enabled, disabled, total | `wireguard/client`, `client` | Stan, transfer, interfejsy/urządzenia i błędy; domyślnie ukryj adresy/tożsamości, bez danych logowania i poufnych logów. |

#### Pobieranie i automatyzacja multimediów

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `autobrr` | M | approvedPushes, rejectedPushes, filters, indexers | `release/stats`, `filters`, `release/indexers` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `bazarr` | S | missingEpisodes, missingMovies | `movies`, `episodes` | liczba braków napisów; ograniczona lista tytułów/języków dopiero po weryfikacji pełnej odpowiedzi |
| `deluge` | M | leech, download, seed, upload | — | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `develancacheui` | M | cachehitbytes, cachemissbytes | `DownloadStats/GetTotalDownloadStats` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `downloadstation` | M | leech, download, seed, upload | `list` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `fileflows` | M | queue, processing, processed, time | `api/status`, `webhook/fenrus` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `flood` | M | leech, download, seed, upload | `torrents` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `jackett` | S | configured, errored | `indexers` | listę indekserów i status/błąd jeśli dostępny; bez kluczy i danych logowania trackerów |
| `jdownloader` | M | downloadCount, downloadTotalBytes, downloadBytesRemaining, downloadSpeed | `/` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `lidarr` | E | wanted, missing, queued, artists | `artist`, `wanted/missing`, `queue/status`, `calendar` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `maintainerr` | S | itemsHandled, episodesHandled, moviesHandled, showsHandled, seasonsHandled, reclaimable, movieReclaimable, showReclaimable, totalCapacity | — | liczniki przetworzenia/miejsca do odzyskania; zweryfikuj listę pozycji/reguł tylko do odczytu, bez usuwania |
| `medusa` | M | wanted, queued, series | `?cmd=shows.stats`, `?cmd=future` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `mylar` | M | series, issues, wanted | `getIndex`, `seriesjsonListing`, `getWanted` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `nzbget` | M | rate, remaining, downloaded | `status` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `prowlarr` | S | numberOfGrabs, numberOfQueries, numberOfFailGrabs, numberOfFailQueries | `indexer`, `indexerstats` | zapytania/pobrania/błędy; zweryfikuj statystyki per indekser i ograniczoną historię bez fraz wyszukiwania |
| `pyload` | M | speed, active, queue, total | `statusServer` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `qbittorrent` | E | leech, complete, seed, download, upload | `torrents/info` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `qui` | M | leech, download, seed, upload, total, errored, ratio, freeSpace | `instances/{instance}/torrents?limit=1`, `torrents/cross-instance?limit=1` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `radarr` | E | wanted, missing, queued, movies | `movie`, `queue/status`, `queue/details`, `calendar` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `readarr` | M | wanted, queued, books | `book`, `queue/status`, `wanted/missing`, `calendar` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `rutorrent` | M | active, upload, download | — | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `sabnzbd` | M | rate, queue, timeleft | `queue` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `slskd` | M | slskStatus, updateStatus, downloads, uploads, sharedFiles | `application`, `transfers/downloads`, `transfers/uploads` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `sonarr` | E | wanted, missing, queued, series | `series`, `queue`, `wanted/missing`, `queue/details`, `calendar` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `sportarr` | M | wanted, queued, leagues | `wanted/missing`, `queue`, `leagues` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `tdarr` | M | queue, processed, errored, saved | — | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `transmission` | M | leech, download, seed, upload | — | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |
| `unmanic` | M | active_workers, total_workers, records_total | `workers/status`, `pending/tasks` | Kolejka, postęp, ETA, błędy/wstrzymanie, ostatnie ukończone jeśli dostępne; limit listy, tytuły opcjonalne. |

#### Biblioteki, transmisje i zamówienia multimediów

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `atsumeru` | M | series, archives, chapters, categories | `info` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `audiobookshelf` | S | podcasts, podcastsDuration, books, booksDuration | `libraries` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `booklore` | M | libraries, books, reading, finished | — | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `bookorbit` | M | books, authors, series, storage, reading, finished | — | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `calibreweb` | M | books, authors, categories, series | `opds/stats` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `channelsdvrserver` | M | shows, recordings, scheduled, passes | `dvr` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `dispatcharr` | M | channels, streams | `api/accounts/token/`, `api/channels/channels/`, `proxy/ts/status` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `emby` | E | movies, series, episodes, songs | `Sessions`, `Items/Counts`, `Sessions/{sessionId}/Playing/Unpause`, `Sessions/{sessionId}/Playing/Pause` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `hdhomerun` | M | channels, hd, tunerCount, channelNumber, channelNetwork, signalStrength, signalQuality, symbolQuality, networkRate, clientIP | `lineup.json`, `status.json` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `immich` | E | users, photos, videos, storage | `server-info/version`, `server-info/statistics`, `server-info/stats`, `server/version`, `server/statistics` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `jellyfin` | E | movies, series, episodes, songs, albums | `emby/Sessions?api_key={key}`, `emby/Items/Counts?api_key={key}`, `emby/Sessions/{sessionId}/Playing/Unpause?api_key={key}`, `emby/Sessions/{sessionId}/Playing/Pause?api_key={key}`, `Sessions`, `Items/Counts`, `Sessions/{sessionId}/Playing/Unpause`, `Sessions/{sessionId}/Playing/Pause` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `jellystat` | S | songs, movies, episodes, other | `stats/getViewsByLibraryType` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `kavita` | S | seriesCount, totalFiles | `/` | liczba serii/plików; zweryfikuj listę bibliotek tylko do odczytu, okładki/postęp opcjonalnie |
| `komga` | S | libraries, series, books | `libraries`, `series`, `series/list`, `books`, `books/list` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `navidrome` | S | — | `getNowPlaying` | bieżące odtwarzanie; limit transmisji, postęp tylko jeśli obecny; liczniki katalogu wymagają weryfikacji |
| `ombi` | M | pending, approved, available | `Request/count` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `photoprism` | E | albums, photos, videos, people, favorites, review, places, countries, live, folders, archived | — | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `plex` | E | streams, albums, movies, tv | `/` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `romm` | S | platforms, totalRoms, saves, states, screenshots, totalfilesize | `stats` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `seerr` | E | pending, approved, available, completed, processing, issues | `request/count`, `issue/count` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `stash` | D | scenes, scenesPlayed, playCount, playDuration, sceneSize, sceneDuration, images, imageSize, galleries, performers, studios, movies, tags, oCount | `graphql` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `suwayomi` | M | download, nondownload, read, unread, downloadedread, downloadedunread, nondownloadedread, nondownloadedunread | — | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `tautulli` | S | — | `get_activity` | bieżące transmisje get_activity; wybieralne parametry, transkodowanie/jakość; osobno zweryfikuj historię |
| `tracearr` | M | streams, transcodes, directplay, bitrate | `streams` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `tubearchivist` | M | downloads, videos, channels, playlists | `stats/download`, `stats/video`, `stats/channel`, `stats/playlist` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `xteve` | M | streams_all, streams_active, streams_xepg | — | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |
| `yourspotify` | M | songs, time, artists | `songs_per`, `time_per`, `different_artists_per` | Wybieralne liczniki, aktywność, transmisje, postęp i ostatnie pozycje jeśli dostępne; w razie potrzeby ukryj użytkowników/tytuły. |

#### Automatyzacja, czujniki, energia i druk

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `esphome` | M | total, online, offline, offline_alt, unknown | — | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `evcc` | M | pv_power, grid_power, home_power, charge_power | `state` | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `frigate` | S | cameras, uptime, version | — | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `homeassistant` | S | people_home, lights_on, switches_on | — | podsumowania stanów domen/encji; jawny wybór encji; bez śledzenia ludzi i sterowania |
| `homebridge` | S | updates, child_bridges | `/` | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `moonraker` | S | printer_state, print_status, print_progress, layers | `print_stats`, `display_status`, `webhooks` | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `octoprint` | M | printer_state, temp_tool, temp_bed, job_completion | `printer`, `job` | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `opendtu` | S | yieldDay, relativePower, absolutePower, limit | — | Urządzenia/stany, bieżąca telemetria, alarmy i próbkowane wykresy ze znacznikami czasu; bez zdalnego przełączania i sterowania drukarką. |
| `spoolman` | S | — | `spool` | istniejące mapowanie szpul; ograniczona lista masy/materiału jeśli dostępna |

#### Rozwój, projekty i komunikacja

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `azuredevops` | M | result, status, totalPrs, myPrs, approved | `git/repositories/{repositoryId}/pullrequests`, `build/Builds?branchName={branchName}&definitions={definitionId}` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `gitea` | S | repositories, notifications, issues, pulls | `notifications?limit=1`, `repos/issues/search?type=issues&limit=1`, `repos/issues/search?type=pulls&limit=1`, `repos/search?limit=1` | repozytoria/zgłoszenia/PR/powiadomienia; ostatnie wpisy po weryfikacji odpowiedzi i zakresu |
| `gitlab` | M | groups, issues, merges, projects | `users/{user_id}/associations_count` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `gotify` | S | apps, clients, messages | `application`, `client`, `message` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `karakeep` | M | bookmarks, favorites, archived, highlights, lists, tags | `users/me/stats` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `linkwarden` | M | links, collections, tags | `collections`, `tags` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `mailcow` | M | domains, mailboxes, mails, storage | `domain/all` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `ntfy` | D | title, message, priority, lastReceived, tags | `{topic}/json?poll=1&since=latest` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `trilium` | M | version, notesCount, dbSize | `metrics?format=json` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |
| `vikunja` | M | projects, tasks7d, tasksOverdue, tasksInProgress | `projects`, `tasks/all?filter=done%3Dfalse&sort_by=due_date`, `tasks?filter=done%3Dfalse&sort_by=due_date` | Stan repozytoriów/buildów/zadań, liczniki pracy, ostatnie rekordy i filtry gdy możliwe; bez scalania/wysyłania/zapisu. |

#### Gry i media społecznościowe

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `battlenet` | L | level, itemLevel, achievements, mythic, paragon, rift, elites, monsters, heroes, season, acts, league, matches, seasonMatches, points | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `gamedig` | M | status, name, map, currentPlayers, players, maxPlayers, bots, ping | — | Wybieralne statystyki, rankingi, ostatnia aktywność i ograniczona lista gier/znajomych; bez pobierania prywatnych profili i danych poufnych. |
| `gog` | L | games, played, achievements | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `mastodon` | M | user_count, status_count, domain_count | `instance` | Wybieralne statystyki, rankingi, ostatnia aktywność i ograniczona lista gier/znajomych; bez pobierania prywatnych profili i danych poufnych. |
| `minecraft` | M | players, version, status, latency | — | Wybieralne statystyki, rankingi, ostatnia aktywność i ograniczona lista gier/znajomych; bez pobierania prywatnych profili i danych poufnych. |
| `nintendo` | L | played, first, since | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `psn` | L | level, progress, platinum, gold, silver, bronze, trophies, plus, friends | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `retroachievements` | L | points, rank, mastered, beaten, softcore, truePoints | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `riot` | L | rank, lp, winRate, level, matches, flex | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `steam` | L | level, progress, games, played, lately, friends | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `wargaming` | L | battles, wins, damage, rating, frags, survived | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |
| `xbox` | L | score, achievements, games, friendsOnline | — | Wykorzystaj istniejący mechanizm listy; nie dubluj widoku. |

#### Finanse, dom i wiedza

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `coinmarketcap` | S | — | `v1/cryptocurrency/quotes/latest` | istniejące notowania; wybrane symbole, porównanie agregatów; bez integracji transakcji |
| `firefly` | D | networth, budget | `v1/summary/basic`, `v1/available-budgets` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `ghostfolio` | M | gross_percent_today, gross_percent_1y, gross_percent_max, net_worth | `v2/portfolio/performance?range=1d`, `v2/portfolio/performance?range=1y`, `v2/portfolio/performance?range=max`, `v1/user` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `homebox` | M | items, totalWithWarranty, locations, labels, users, totalValue | — | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `lubelogger` | M | vehicles, serviceRecords, reminders | `vehicle/info` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `mealie` | M | recipes, users, categories, tags | `groups/statistics`, `households/statistics` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `paperlessngx` | S | total, inbox | `statistics/?format=json` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `plantit` | M | events, plants, photos, species | `stats` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `sparkyfitness` | M | eaten, burned, remaining, steps | `api/dashboard/stats` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `stocks` | S | — | `v1/quote`, `v1/stock/market-status` | istniejące notowania/status; konfigurowalna lista z limitem; historia wymaga weryfikacji dostawcy |
| `tandoor` | M | users, recipes, keywords | `space`, `keyword` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |
| `wallos` | M | activeSubscriptions, nextRenewingSubscription, previousMonthlyCost, thisMonthlyCost, nextMonthlyCost | `subscriptions/get_monthly_cost.php`, `subscriptions/get_subscriptions.php` | Opcjonalne agregaty, trendy, terminy i ograniczone listy jeśli dozwolone; dane finansowe/osobiste tylko po świadomym wyborze. |

#### Narzędzia, własne dane i treści

| Widget | Stan | Obecne klucze pól kompaktowych | Istniejące statyczne endpointy | Propozycja szczegółów / weryfikacja |
|---|---|---|---|---|
| `calendar` | U | — | — | już widok kalendarza/listy; tylko skonfigurowane wydarzenia/zakres, bez dodatkowych prywatnych kalendarzy |
| `changedetectionio` | S | diffsDetected, totalObserved | `watch` | Wzbogacenie tylko istniejącego payloadu lub konfiguracji, ograniczone listy i kontrola prywatności; bez dowolnych endpointów serwera. |
| `customapi` | X | — | — | użytkownik definiuje mapowania; tylko układ i ograniczone wiersze, bez automatycznego wykrywania endpointów |
| `feed` | U | — | — | już lista wpisów; limit i filtr wieku z dostępnego feedu, bez powielania całych artykułów |
| `freshrss` | M | subscriptions, unread | `/` | Wzbogacenie tylko istniejącego payloadu lub konfiguracji, ograniczone listy i kontrola prywatności; bez dowolnych endpointów serwera. |
| `gatus` | M | up, down, uptime | `api/v1/endpoints/statuses` | Wzbogacenie tylko istniejącego payloadu lub konfiguracji, ograniczone listy i kontrola prywatności; bez dowolnych endpointów serwera. |
| `iframe` | X | — | — | osadza dowolną zawartość, brak kontraktu danych; bez rozszerzonego odczytu |
| `miniflux` | S | unread, read | `feeds/counters` | Wzbogacenie tylko istniejącego payloadu lub konfiguracji, ograniczone listy i kontrola prywatności; bez dowolnych endpointów serwera. |
| `mjpeg` | X | — | — | osadzenie kamery, nie API statystyk; bez rozszerzonego odczytu lub nagrywania |
| `myspeed` | M | ping, download, upload | `speedtests?limit=1` | Wzbogacenie tylko istniejącego payloadu lub konfiguracji, ograniczone listy i kontrola prywatności; bez dowolnych endpointów serwera. |
| `nextcloud` | E | cpuload, memoryusage, freespace, activeusers, numfiles, numshares, users, activenow, sharelinks, openlinks, dbsize, newversion, appupdates | `ocs/v2.php/apps/serverinfo/api/v1/info?format=json`, `ocs/v2.php/apps/serverinfo/api/v1/info?format=json&skipApps=false&skipUpdate=false` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |
| `speedtest` | E | download, upload, ping | `speedtest/latest`, `v1/results/latest` | Utrzymanie i regresja; nowe pola dopiero po potwierdzeniu źródła. |


Status counts / Liczba wg statusu: C=123, E=16, L=11, P=16, U=7, X=4

## Gallery refresh / Aktualizacja galerii

**EN:** For each accepted extended widget, generate real application screenshots with deterministic, non-sensitive fixtures. Capture matching desktop and mobile layouts, English/Polish and light/dark where the product gallery offers these variants. Verify language/theme switching and image loading in the gallery. Never publish conceptual mockups as application screenshots. Document tests that ran and any real service versions or permissions that have not yet been verified. Hold gallery publishing until the owner accepts the corresponding build.

**PL:** Dla każdego odebranego rozszerzonego widgetu wykonać rzeczywiste zrzuty działającej aplikacji na kontrolowanych, nieprywatnych danych testowych. Ująć zgodne układy desktop/mobile, EN/PL oraz jasny/ciemny, jeśli galeria oferuje oba motywy. Sprawdzić przełączanie języka i motywu oraz ładowanie grafik. Nie publikować szkiców koncepcyjnych jako zrzutów aplikacji. Odnotować przeprowadzone testy oraz niezweryfikowane rzeczywiste wersje usług lub uprawnienia. Publikacja galerii dopiero po odbiorze odpowiedniego obrazu przez właściciela.

## Prepared batch / Przygotowana partia (01.01.2027)

**EN:** Nine infrastructure/network widgets, five backup providers and six media/indexer widgets have been prepared separately, with official endpoint contract fixtures and targeted tests. They are staged on this branch and are not in the current dev image. HBM remains limited to the seven aggregate counters its scoped API returns; no fabricated backup history. Combined regression and actual service acceptance remain open.

**PL:** Na osobnej gałęzi przygotowano dziewięć widgetów infrastruktury/sieci, pięć systemów backupu oraz sześć widgetów multimediów/indekserów. Kontrakty oficjalnego API i ukierunkowane testy sprawdzono na danych testowych. Nie są częścią bieżącego obrazu dev. HBM pozostaje przy siedmiu licznikach udostępnianych przez ograniczone API; nie tworzymy pozornej historii kopii. Wspólna regresja i odbiór rzeczywistych usług pozostają otwarte.

**EN:** An additional 27 catalog widgets (plus Docker, a runtime-only widget) now have opt-in, individually selectable numeric charts from real observed readings (114 typed fields in total). No additional API calls or historical backfill are performed.

**PL:** Dodatkowe 27 widgetów katalogowych (oraz Docker dostępny poza katalogiem) otrzymuje opcjonalną historię 114 zweryfikowanych liczbowych parametrów, z osobnymi przełącznikami. Dane pochodzą z rzeczywistych odczytów, bez dodatkowych wywołań API i bez przywracania nieistniejącej historii.

## Common widget mode control / Wspólny przełącznik trybu widgetu

**EN:** In every compatible widget editor put the approved Standard view / Extended view dropdown and Save button in one row, below connection and authentication fields, before the compact data options. A full-width divider separates an always-editable Additional settings section with logically grouped fields, rows and independently selectable charts. Standard mode opens the configured details in the preview when enabled; extended permanently shows them and disables tile click/hover preview, leaving the application link operational. Use shared switches, selects, consistent sizing, spacing and responsive grids, including Netdata and server widgets. This supersedes the earlier slider proposal. No YAML editing is required for these choices.

**PL:** W każdym zgodnym edytorze zatwierdzona lista rozwijana „Widok standardowy” / „Widok rozszerzony” i przycisk „Zapisz” w jednym wierszu, pod adresem i uwierzytelnieniem, nad podstawowymi danymi. Separator na całą szerokość przed zawsze dostępnymi „Ustawieniami dodatkowymi”, z logicznymi grupami oraz niezależnie wybieranymi danymi i wykresami. Standardowy kafel otwiera skonfigurowane szczegóły w podglądzie, gdy aktywny; rozszerzony pokazuje je stale i wyłącza podgląd przez kliknięcie/najechanie, nie blokuje linku do aplikacji. Jednakowe suwaki, pola, wymiary, odstępy i responsywne siatki również dla Netdata i widgetów serwerowych. Zastępuje wcześniejszą propozycję suwaka. Bez konieczności edycji YAML.

**Integration evidence / Weryfikacja integracji:** 213/213 focused tests passed for the 43 prepared expansions; real services, individual upstream versions and owner acceptance remain separate checks. / 213/213 testów ukierunkowanych zakończonych powodzeniem dla 43 przygotowanych rozszerzeń; rzeczywiste usługi, konkretne wersje dostawców i odbiór właściciela to odrębne kontrole.

**Shared section editor header / Wspólny nagłówek edytora sekcji (01.01.2027, owner accepted):** In both service and bookmark section editors keep section name/icon and its Name and icon control on the left, section reorder arrows centered, count and expand/collapse at the right. When open, draw a full-width divider below the header before the entries. Preserve per-item arrows and keyboard interaction; narrow layouts reduce the edit control to its accessible icon and truncate long section names with a visible title. / W edytorach usług i skrótów nazwa z ikoną oraz przycisk „Nazwa i ikona” po lewej, strzałki kolejności sekcji na środku, licznik i zwijanie po prawej. Po rozwinięciu separator na całą szerokość przed listą. Strzałki elementów i obsługa klawiaturą pozostają, na wąskim ekranie dostępna ikona edycji oraz skrócona długa nazwa sekcji.

Section edit control refinement: no surrounding frame or fill in the idle state; pencil and label only, accessible hover/focus. / Korekta: bez ramki i wypełnienia w stanie spoczynku, tylko ołówek i napis; dostępny hover/fokus.

**EN — Additional session charts (four catalog widgets):** Syncthing completion, connected peer count, error count and bytes; Argo CD application/sync/health counts (also when hidden in the compact tile); Watchtower last scan gauges; Zabbix problem-trigger severity counts. Reuse existing mapped requests only, typed numbers or strict exporter numeric messages, never zero for unavailable measurements. Watchtower's experimental endpoint may not be enabled. No real-service acceptance yet. Upstream contracts: [Syncthing completion](https://docs.syncthing.net/v1.29.6/rest/db-completion-get.html), [Syncthing connections](https://docs.syncthing.net/rest/system-connections-get.html), [Argo CD health](https://argo-cd.readthedocs.io/en/stable/operator-manual/health/), [Watchtower metrics](https://containrrr.dev/watchtower/metrics/), [Zabbix trigger.get](https://www.zabbix.com/documentation/current/en/manual/api/reference/trigger/get).

**PL — Dalsze wykresy sesji (cztery widgety):** Syncthing postęp synchronizacji, liczba połączonych urządzeń, liczba błędów i bajty; Argo CD liczniki aplikacji/synchronizacji/stanu również bez liczby na kompaktowym kaflu; Watchtower liczniki ostatniego skanowania; Zabbix liczby aktywnych triggerów według ważności. Bez nowych zapytań i sztucznej historii, brak danych nie jest zerem. Endpoint Watchtower może być wyłączony. Brak odbioru na rzeczywistych usługach.

**22:05 CET — running preparation tally / Stan przygotowań:** 47 catalog expansions prepared (20 specialist, 27 session history); prior 213/213 plus current targeted batch 32/32 including the latest group editor and four widgets, lint clean. 74 of 177 catalog entries have existing or prepared extended views, not all live-tested. / 47 rozszerzeń przygotowanych (20 specjalistycznych, 27 historii sesji), wcześniejsze 213/213 i bieżące 32/32 testów celowanych, w tym edytor sekcji i cztery widgety; lint bez błędów. 74/177 pozycji posiada istniejący lub przygotowany widok rozszerzony, nie wszystkie sprawdzone na rzeczywistych usługach.

## Product comparison refresh / Aktualizacja porównania produktu

**EN:** Once the new widget batch is accepted, refresh both the gallery and the existing [Homepage comparison](https://spdpcbuild-dev.github.io/spdpage/homepage/) in English and Polish. Use the same non-sensitive fixture responses for the compatible pinned upstream Homepage version and the accepted SPDpage build, actual app screenshots rather than generated imitations, comparable viewport/theme, compact and extended variants where meaningful, clear fixture labels. Update the comparison table and counts from the audited catalogue; distinguish shared widgets, added widgets, genuinely extended views and session-only numeric charts. Describe GUI configuration, preserved YAML compatibility and independent selection without claiming unsupported upstream limitations. Keep roadmap-only 1.1.1 features out of the shipped feature comparison. Verify both language versions, light/dark images and switching, actual screenshots, links and layout before public publishing; preserve the existing versioning/release policy. Reuse `scripts/screenshots.py`, `website/build.mjs`, `website/text.mjs` and the existing website browser tests; extend with a fixture-driven per-widget screenshot runner rather than drawing each graphic by hand.

**PL:** Po odbiorze nowej partii odświeżyć galerię oraz istniejące [porównanie z Homepage](https://spdpcbuild-dev.github.io/spdpage/pl/homepage/) w EN i PL. Te same nieprywatne dane testowe dla zgodnej przypiętej wersji Homepage i odebranego SPDpage, prawdziwe zrzuty, porównywalny viewport/motyw, kompaktowy i rozszerzony wariant tam, gdzie ma sens; jasna adnotacja o danych testowych. Zaktualizować tabelę i liczniki na podstawie audytu, rozróżnić widgety wspólne, nowe, rzeczywiście rozszerzone i wykresy odczytów sesji. Opisać konfigurację GUI, zgodność YAML i niezależny wybór danych bez niepotwierdzonych twierdzeń o Homepage. Funkcje planowane na 1.1.1 nie są funkcjami wydanymi. Przed publikacją test EN/PL, jasny/ciemny, przełączanie, rzeczywiste zrzuty, linki i układ; zachować dotychczasowe zasady wydawnicze. Rozszerzyć istniejące `scripts/screenshots.py`, `website/build.mjs`, `website/text.mjs` i testy przeglądarkowe o automatyczne zrzuty per widget z fixture, zamiast ręcznie rysować każdą grafikę.

**22:25 CET — shared configuration verified / Weryfikacja wspólnej konfiguracji:** 41 targeted regression tests + five representative standard-view editor cases (network, backup, media, numeric history and server widgets) passed; lint passed. The accepted dropdown and inline Save, separated always-accessible additional options, consistent Netdata/server controls and suppression of the preview for expanded cards apply to the preparation batch as well. / 41 testów regresji i pięć reprezentatywnych przypadków edytora w widoku standardowym (sieć, backup, multimedia, historia liczbowa, serwery) zaliczone; lint zaliczony. Zatwierdzona lista wyboru i „Zapisz”, wydzielone i zawsze dostępne dodatkowe opcje, wspólne kontrolki Netdata/serwerów i blokada podglądu przy rozszerzonym kaflu obowiązują też następną partię.

**22:34 CET — download and automation charts / wykresy pobierania i automatyzacji:** 12 further catalog widgets (Autobrr, DevelancacheUI, Download Station, FileFlows, Medusa, Mylar, Readarr, slskd, Sportarr, Unmanic, ESPHome, OctoPrint) now expose independently selectable session charts using existing read results only; no additional API queries or invented historic data. 40 new fields (154 total, 39 catalog widgets and runtime Docker). 66 focused tests, 192 regression tests, ESLint all changed files passed. Real service acceptance remains open. / 12 kolejnych widgetów katalogowych, 40 nowych parametrów (łącznie 154, 39 widgetów katalogowych i Docker poza katalogiem). Wykresy korzystają wyłącznie z istniejących rzeczywistych odczytów, bez dodatkowych zapytań i sztucznej historii. 66 testów celowanych, 192 regresyjne oraz lint przeszły. Odbiór rzeczywistych usług otwarty.

**Prepared tally / Stan przygotowań:** 59 catalogue extensions (20 specialist + 39 chart-based); 86/177 catalogue entries have existing or prepared extended views, not all live-tested. / 59 rozszerzeń przygotowanych (20 specjalistycznych + 39 wykresowych); 86/177 pozycji posiada istniejący lub przygotowany tryb rozszerzony, nie wszystkie sprawdzone na rzeczywistych usługach.

**22:36 CET — storage and network / pamięć masowa i sieć:** DiskStation, QNAP, OMV and UniFi Drive use observed existing readings; TrueNAS adds charts and sanitized read-only v2 `disk.query` details (only the newer API version). Pi-hole 5/6, Technitium, Traefik, Nginx Proxy Manager, NetBird, Headscale add read-only/configurable summaries and lists, sensitive labels opt-in. Official contracts and fixtures reviewed, no live acceptance. Storage 109 regression + 15 integration tests, network 11 tests, both scoped ESLint passed. / DiskStation, QNAP, OMV i UniFi Drive korzystają z odczytów, TrueNAS dodaje wykresy i oczyszczoną listę dysków tylko przez nowsze API v2. Pi-hole 5/6, Technitium, Traefik, NPM, NetBird, Headscale otrzymują konfigurowalne podsumowania i listy tylko do odczytu, wrażliwe nazwy opt-in. Testy: storage 109 regresji + 15 integracji, sieć 11, lint obu bez błędów; odbiór usług pozostaje otwarty.

**Tally / Stan przygotowań:** 70 new catalog extensions (27 specialized incl. TrueNAS + 43 solely chart-based; TrueNAS is additionally chart-enabled), 97/177 existing or prepared; 175 typed metrics across 45 runtime types including Docker and the specialized TrueNAS. / 70 nowych rozszerzeń (27 specjalistycznych wraz z TrueNAS + 43 wyłącznie wykresowe; TrueNAS także ma wykresy), 97/177 katalogowych istniejących lub przygotowanych, 175 parametrów wykresów w 45 typach runtime.

**22:38 CET — reading/media / książki i multimedia:** Audiobookshelf, Navidrome, Jellystat, Komga, RomM add independent read-only, capped details and privacy-aware choices (library/title/artist, platform and playtime only opted in where relevant; Jellystat aggregate periods). No private host data or additional mutation. Official API source contracts and fixture tests reviewed; live acceptance remains open. / Audiobookshelf, Navidrome, Jellystat, Komga i RomM: niezależne, ograniczone listy i dane tylko do odczytu, wrażliwe nazwy i czas gry tylko po świadomym włączeniu, Jellystat agregaty. Weryfikacja rzeczywistych usług pozostaje otwarta.

**Tally / Stan przygotowań:** 75 new catalog extensions (32 specialized incl. TrueNAS + 43 solely chart-based), 102/177 existing or prepared; 175 typed metrics across 45 runtime types including Docker and specialized TrueNAS. / 75 nowych rozszerzeń (32 specjalistyczne z TrueNAS + 43 wyłącznie wykresowe), 102/177 katalogowych istniejących lub przygotowanych.

**22:39 CET — operations monitoring / monitoring operacyjny:** Grafana, Dockhand, Komodo, What’s Up Docker and UptimeRobot get independently configurable, restricted read-only operational summaries and bounded detail lists, plus source-supplied response time history where available (UptimeRobot). Sensitive names opt-in, no raw URLs or tokens exposed. API-specific contracts and fixtures tested, user-service acceptance remains open. / Grafana, Dockhand, Komodo, What’s Up Docker i UptimeRobot otrzymują konfigurowalne podsumowania i ograniczone listy tylko do odczytu, wraz z historią czasu odpowiedzi dostarczaną przez źródło (UptimeRobot). Wrażliwe nazwy opt-in, bez surowych URL i tokenów; odbiór usług użytkownika pozostaje otwarty.

**Tally / Stan przygotowań:** 80 new catalog extensions (37 specialized incl. TrueNAS + 43 solely chart-based), 107/177 existing or prepared; 175 typed metrics across 45 runtime types including Docker and specialized TrueNAS. / 80 nowych rozszerzeń (37 specjalistycznych wraz z TrueNAS + 43 wyłącznie wykresowe), 107/177 pozycji istniejących lub przygotowanych.

**23:00 CET — Netdata catalogue usability / czytelność katalogu Netdata:** The owner-approved DEV correction 3601c9c605233766b34d631d83a43e660bfd997e is carried into this preparation branch without adding another catalogue widget: semantic groups, category filter, localized core metric names and searchable stable IDs; stored selections unchanged. / Poprawkę DEV przeniesiono na gałąź przygotowawczą, bez zwiększania liczby widgetów: kategorie tematyczne, filtr, lokalizowane czytelne nazwy głównych mierników i wyszukiwalne identyfikatory; dotychczasowe wybory bez zmian.

**23:02 CET — download/library/productivity metrics / pobieranie, biblioteki i produktywność:** 15 more audited existing widgets receive 53 independently selectable observations: SABnzbd, Atsumeru, BookLore, BookOrbit, Calibre-Web, Channels DVR, Ombi, Suwayomi, TubeArchivist, Karakeep, Linkwarden, Mailcow, Trilium, Vikunja and HDHomeRun. No new upstream requests; personal reading data, messages, item names and tuner client/IP details excluded. All six GUI locales checked, 72 tests and scoped lint passed. Live service acceptance remains open. / 15 kolejnych widgetów, 53 parametry włączane osobno; bez dodatkowych zapytań i bez ujawniania prywatnych danych czytania, wiadomości, nazw pozycji, adresów IP i klientów tunera. Sześć języków GUI, 72 testy i lint zaliczone; odbiór usług pozostaje otwarty.

**Tally / Stan przygotowań:** 95 new catalogue extensions (37 specialized + 58 solely chart-based), 122/177 existing or prepared; 228 typed fields across 60 runtime types. / 95 nowych rozszerzeń (37 specjalistycznych + 58 wyłącznie wykresowych), 122/177 z istniejącym lub przygotowanym trybem; 228 pól w 60 typach runtime.

**23:03 CET — preview eligibility / dostępność podglądu:** Only real extended/list widgets may open preview; compact-only widgets never trigger or duplicate their compact data inside it. Mixed tiles show only their supported details; permanently expanded cards and application links retain existing behavior. / Podgląd wyłącznie dla widgetów z rzeczywistym trybem rozszerzonym lub listą; podstawowe nie uruchamiają podglądu ani nie są w nim powielane, kafle mieszane pokazują tylko wspierane szczegóły. Tryb stale rozszerzony i link działają jak wcześniej.

**23:05 CET — privacy-aware network, game and knowledge widgets / sieć, gry i wiedza:** Five read-only network views (Tailscale, Gluetun, Cloudflared, CrowdSec, NextDNS); five observed metric widgets (GameDig, Minecraft, Mastodon, Azure DevOps, GitLab); seven knowledge/household widgets (Homebox, Mealie, Paperless-ngx, PlantIt, Changedetection.io, FreshRSS, Miniflux), including three specialized aggregate blocks. No raw private identities or URLs from network detail APIs; Minecraft player names and IDs discarded, authentication cache scopes tightened for Homebox and FreshRSS, and monetary history excluded. Six languages and EN/PL docs; fixture and regression testing, live services not yet accepted. / Pięć nowych odczytów sieciowych, pięć wykresów gier i narzędzi deweloperskich oraz siedem widgetów domowych/wiedzy (trzy również z blokiem agregatów). Bez prywatnych identyfikatorów, danych graczy i adresów URL; doprecyzowano izolację pamięci uwierzytelniania Homebox/FreshRSS; pominięto historię finansową. Sześć języków GUI, dokumentacja EN/PL, testy na danych testowych; odbiór live otwarty.

**Tally / Stan przygotowań:** 112 new extensions (45 specialized + 67 solely chart-based), 139/177 existing or prepared; 265 typed fields across 72 runtime types. / 112 nowych rozszerzeń (45 specjalistycznych + 67 wyłącznie wykresowych), 139/177, 265 pól w 72 typach runtime.

**23:07 CET — telemetry and hardware / telemetria i sprzęt:** APC UPS, Pterodactyl, Frigate (system statistics only; no event requests in extended mode), Moonraker, OpenDTU and Spoolman gain selectable, sanitized read-only telemetry. No remote controls, camera recordings or private names. Official contracts checked, six locales, 59 tests and scoped lint passed; physical devices and live services still need acceptance. / Sześć rozszerzeń z konfigurowalnymi danymi tylko do odczytu, Frigate nie pobiera zdarzeń kamer w rozszerzonym trybie; bez zdalnego sterowania, nagrań i prywatnych nazw. Sześć języków, 59 testów i lint; odbiór urządzeń fizycznych i usług pozostaje otwarty.

**Tally / Stan przygotowań:** 118 new extensions (51 specialized + 67 solely chart-based), 145/177 existing or prepared; 265 typed fields across 72 runtime types. / 118 nowych rozszerzeń (51 specjalistycznych + 67 wyłącznie wykresowych), 145/177, 265 pól w 72 typach runtime.

**23:14 CET — optional quote and household details / opcjonalne notowania i dane domowe:** CoinMarketCap and Stocks get individually selectable current quote detail fields from existing responses, no extra queries, history or transaction features. LubeLogger, Wallos, Ghostfolio and SparkyFitness charts are zero-selected by default, based only on permitted existing aggregate observations; Tandoor recipe/keyword/user counts. Firefly and ntfy deliberately deferred (financial currency scope and private message content, respectively). Calendar/Feed already have functional list/agenda modes and no useful nonduplicating safe addition within existing scopes. Six GUI languages and EN/PL docs. / CoinMarketCap i Stocks: osobne przełączniki bieżących parametrów, bez dodatkowych żądań, historii ani transakcji. LubeLogger, Wallos, Ghostfolio i SparkyFitness bez domyślnie zaznaczonych wykresów, wyłącznie istniejące dopuszczalne agregaty; Tandoor liczniki. Firefly i ntfy odłożone z uwagi na zakres finansowy/prywatne treści. Calendar/Feed mają funkcjonalne istniejące widoki; brak sensownego odrębnego rozszerzenia w bieżącym zakresie. Sześć języków GUI, dokumentacja EN/PL.

**Tally / Stan przygotowań:** 125 new catalogue extensions (53 specialized + 72 solely chart-based), 152/177 existing or prepared; 279 typed fields across 77 runtime types. / 125 rozszerzeń (53 specjalistyczne + 72 wykresowe), 152/177, 279 pól w 77 typach runtime.

**23:16 CET — final network administration / administracja siecią:** Authentik, NetAlertX, Pangolin, WireGuard Easy, UniFi get verified read-only aggregate and configurable detail views; no additional safe contract for SWAG Dashboard was validated, and OpenWrt already has configurable per-method views. 41 isolated tests and scoped lint passed; live acceptance pending. / Pięć nowych konfigurowalnych widoków tylko do odczytu. Nie potwierdzono dodatkowego bezpiecznego kontraktu SWAG, OpenWrt ma istniejące widoki metod. 41 testów i lint; odbiór usług otwarty.

**Tally / Stan przygotowań:** 130 new catalogue extensions (58 specialized + 72 solely chart-based), 157/177 existing or prepared; 279 typed fields across 77 runtime types. / 130 nowych rozszerzeń (58 specjalistycznych + 72 wykresowe), 157/177, 279 pól w 77 typach runtime.

**Gallery / Galeria:** A second matched batch of 64 native component WebP captures (TrueNAS, Komga, RomM, UptimeRobot, Komodo, CrowdSec, OpenDTU, Spoolman; SPDpage vs pinned Homepage v2.11.0, EN/PL × dark/light) is saved in [gallery-prep/2027-01-01-batch2](gallery-prep/2027-01-01-batch2/). Both batches: 128 captures, deterministic fixtures with no live credentials or data, full dashboard not counted. / Druga partia 64 natywnych zrzutów komponentów, dane testowe, EN/PL × jasny/ciemny. Łącznie 128 zrzutów w dwóch partiach, pełny dashboard niezaliczony; bez publikacji.

**23:17 CET — streaming aggregate observations / agregaty transmisji:** Dispatcharr, Tracearr, xTeVe, YourSpotify add 14 existing or verified aggregate observations; no names, tokens or personal playback history in the new charts. YourSpotify samples only after explicit metric selection; Tracearr summary is the default for expanded mode. Stash deliberately deferred due to the sensitive data returned by current statistics contract. / Cztery widgety z 14 agregatami, bez nazw, tokenów i prywatnej historii odtwarzania; YourSpotify dopiero po świadomym włączeniu, Tracearr w rozszerzeniu domyślnie agregaty. Stash odłożony dla prywatności.

**Tally / Stan przygotowań:** 134 new catalogue extensions (58 specialized + 76 solely chart-based), 161/177 existing or prepared; 293 typed fields across 81 runtime types. / 134 nowych rozszerzeń (58 specjalistycznych + 76 wykresowych), 161/177, 293 pola w 81 typach runtime.

**23:18 CET — final monitoring views / końcowe widoki monitoringu:** Pulse and Gotify use restricted aggregate response projections, Homebridge only counts, Glances adds individually configurable CPU/memory, anonymized filesystem/network/GPU metrics without exposing processes, identifiers or duplicating selected base subview. Six locales, 76 isolated tests and lint passed; live acceptance pending. / Cztery rozszerzenia monitoringu tylko do odczytu, Pulse/Gotify agregaty, Homebridge liczniki, Glances niezależne metryki bez nazw i procesów oraz bez dublowania głównego widoku. Sześć języków, 76 testów i lint; odbiór usług otwarty.

**Tally / Stan przygotowań:** 138 new catalogue extensions (62 specialized + 76 solely chart-based), 165/177 existing or prepared; 293 typed fields across 81 runtime types. / 138 nowych rozszerzeń (62 specjalistyczne + 76 wykresowych), 165/177, 293 pola w 81 typach runtime.

**23:20 CET — HBM and isolation / HBM i izolacja:** HBM adds seven optional observed charts from the restricted existing homepage counters without changing the owner-approved 4+3 layout, with unavailable fields preserved. No additional queries or per-job data. Server-side opaque scoped configuration/connection revisions now isolate SWR and chart history on account/source edits; stale scoped requests are rejected before contacting upstream, and malformed TrueNAS disk.query responses never expose raw disk details. / HBM: 7 opcjonalnych wykresów z istniejących liczników, układ 4+3 bez zmian, brakujące odczyty niedostępne. Nie pobieramy historii poszczególnych kopii. Serwerowe, niejawne rewizje zakresu konfiguracji/połączenia rozdzielają cache i historię po zmianie konta/źródła; odrzucają nieaktualne żądania przed odczytem; niepoprawne odpowiedzi TrueNAS nie ujawniają surowych danych dysków.

**Final catalogue tally / Końcowy stan katalogu:** 139 new catalogue extensions (62 specialized + 77 solely chart-based), plus 27 previously existing = 166/177 with explicit extended/list views; 300 chart fields across 82 runtime types (includes Docker and specialized dual-view types). / 139 nowych rozszerzeń (62 specjalistyczne + 77 wykresowych) + 27 istniejących = 166/177; 300 pól w 82 typach runtime. Eleven intentional exceptions: OpenWrt, Calendar, Feed already have useful native per-method/list views (U); Firefly, ntfy, Stash, SWAG Dashboard deferred for unavailable safe additional contract or privacy (D); PrometheusMetric, customapi, iframe, mjpeg generic/embedded (X), no automatic arbitrary queries or fake data. / Jedenaście świadomych wyjątków: OpenWrt, Calendar, Feed mają użyteczne widoki metod/list (U), Firefly, ntfy, Stash, SWAG Dashboard odłożone z uwagi na prywatność lub brak bezpiecznego kontraktu (D), PrometheusMetric, customapi, iframe, mjpeg to typy własnych danych/osadzeń (X).

**23:29 CET — initial priority gallery / galeria pierwszych widgetów:** Third native browser fixture batch: 32 SPDpage + 28 pinned Homepage v2.11.0 captures (HBM has no native upstream counterpart), four narrow mobile Speedtest captures and four separately proven corrected qBittorrent captures (58% vs prior floating-point 57%). 196 stored captures across 24 representative widgets and their available corresponding originals; all EN/PL × dark/light, no unexpected fixture routes or page errors. Full dashboard and live upstream service verification remain open. / Trzecia partia: 32 SPDpage + 28 Homepage (HBM bez natywnego odpowiednika), 4 mobilne Speedtest i 4 odrębne skorygowane qBittorrent (58%). Razem 196 zrzutów 24 reprezentatywnych widgetów i dostępnych oryginałów; EN/PL, jasny/ciemny. Pełny dashboard i rzeczywiste usługi nadal do odbioru.

**Validation / Weryfikacja:** 540/540 integration tests passed on final extensions, then 3,069/3,073 full-suite tests passed in the cloud. Of four reported failures, two were corrected and targeted re-tests passed (Navidrome username privacy expectation and Dispatcharr default compact fields); qBittorrent integer progress rounding was also corrected with 7/7 targeted tests. Remaining two failures also reproduce on unchanged DEV checkout: Caddy local Unix socket EPERM (cloud runtime limitation) and uptime DNS fallback (baseline test timing/reachability). Neither test was weakened. Full rerun excluding those two suites is underway. / 540/540 integracji, pełny pakiet 3069/3073. Dwa błędy poprawiono i ponowne testy zaliczono; dwa pozostałe reprodukowane również na gałęzi DEV w tym środowisku: brak uprawnień Unix socket i test DNS fallback. Nie osłabiano testów; kontrolny rerun bez tych dwóch pakietów trwa.

**23:32 CET — final rerun / końcowe ponowne testy:** 734 files, 3,063/3,063 tests PASS after the corrections, with only the two explicitly identified baseline environment-dependent suites excluded (11 tests total; 9 passed when run separately on the unchanged dev checkout, 2 remain failing locally). The excluded suites and their assertions are unchanged; CI on a suitable runner remains required before merging this branch. / 734 pliki, 3063/3063 testów PASS po poprawkach; wyłącznie dwa wskazane pakiety zależne od środowiska pominięto (11 testów, 9 przeszło oddzielnie na DEV, 2 nie przeszły lokalnie). Testy i asercje pozostają niezmienione; przed scaleniem konieczny CI na właściwym runnerze.

**2027-01-02, 00:33 CET / nocna weryfikacja:** 166/177 coverage unchanged. Latest full prep regression (known cloud-only exclusions) 3077/3078 with only outdated generated manual, regenerated and 11/11 rerun passed, then 21/21 Netdata, 29/29 metric/FRITZ/localization and 8/8 live time-axis tests passed. Re-rendered 64 native observed-metric captures using the global chart settings, added four PeaNUT captures with actual three fixture reads; index 532 images, 56 representative widgets, 516 unique variants. FRITZ!Box direction labels corrected across six locales; seconds/clock setting visible in short live UPS/Netdata axes. No public image/site updated. / Pokrycie bez zmian 166/177. Regresja 3077/3078 z jedyną nieaktualną dokumentacją, poprawioną i sprawdzoną. Kolejne 21/21, 29/29, 8/8 testów ukierunkowanych. Odświeżono zrzuty, uporządkowano indeks, poprawiono etykiety FRITZ!Box oraz sekundy i format godzin na wykresach live. Bez publikacji wersji lub witryny.

**00:35 CET — full validation / pełna weryfikacja:** 3085/3085 tests across 737 files passed (only two independently reproduced environment-specific suites excluded; new live-axis tests 8/8 targeted). 96 additional native captures of eight household/knowledge widgets (three formats × four language/theme variants). Actual gallery inventory 628 captures, 64 representative widget types. No change to 166/177 extension coverage or public image/site. / 3085/3085 w 737 plikach, dwa udokumentowane wyjątki środowiskowe, 8/8 dodatkowych testów osi czasu. 96 natywnych renderów, łącznie 628 zrzutów i 64 typy widgetów. Bez zmian pokrycia funkcjonalnego i publikacji.

### 2027-01-02, compact layout and host tabs
Integrated consolidated dev hotfix 42e9b6b; 257 targeted tests passed. Gallery index: 668 fixture captures of 64 widget types, 652 preferred variations. The compact view and extended host tabs were captured in EN/PL and both themes; offline hosts remain visible without synthetic measurements. Prepared branch only.

Zintegrowano poprawkę 42e9b6b; 257 testów celowanych zaliczonych. Galeria: 668 renderów testowych, 64 typy widgetów, 652 preferowane warianty. Widok standardowy i karty hostów w trybie rozszerzonym utrwalono w EN/PL i obu motywach; host offline pozostaje widoczny bez sztucznych pomiarów. Tylko gałąź przygotowawcza.

Final integrated local regression: **3104/3104 tests, 741 files passed** (excluding the two documented sandbox-only baseline suites, `caddy-export.test.js` and `uptime.test.js`). Gallery index validates **796 native fixture captures / 64 widget types / 780 preferred variants**, including all five compact gallery batches. No production service acceptance is implied. / Końcowa regresja po integracji: **3104/3104 testów, 741 plików**, z wyłączeniem dwóch opisanych testów zależnych od środowiska. Indeks potwierdza **796 renderów testowych / 64 typy / 780 wariantów**, pięć partii widoków standardowych. Nie jest to odbiór usług produkcyjnych.

**01:36 CET — wider visual acceptance / szersza weryfikacja wizualna:** 192 additional native fixture captures covering 16 infrastructure widgets (SPDpage standard/extended and pinned Homepage compact, EN/PL × dark/light). Every expanded chart has three observations; no unexpected routes or browser errors. Targeted component and metric tests passed (46 + 34, including overlapping shared tests), plus 14 focused OPNsense/label/catalog checks. Changed only the OPNsense cumulative WAN byte labels in six application locales to distinguish totals from current traffic rates. Inventory 988 screenshots, 80 widget types, 972 preferred variants; 166/177 extension coverage unchanged; no public image/site. / 192 dodatkowe natywne zrzuty 16 widgetów, EN/PL × oba motywy, trzy warianty. Każdy rozszerzony wykres ma trzy obserwacje; brak błędów przeglądarki lub nieoczekiwanych tras. Testy celowane zaliczone (46 + 34, część wspólna), dodatkowo 14 dla OPNsense/etykiet/katalogu. Sumaryczne liczniki WAN jednoznacznie nazwane w sześciu językach. Indeks 988 obrazów, 80 typów, 972 warianty; funkcjonalnie 166/177 bez zmian. Bez publikacji.

**2027-01-02, 02:05 CET — download and media-processing visual validation / weryfikacja wizualna pobierania i przetwarzania:** 192 additional native fixture screenshots, 16 new widget types, SPDpage compact/extended and pinned Homepage compact, EN/PL × dark/light. Three distinct actual fixture observations per selected chart, all required routes, no unexpected routes or page errors. 96/96 targeted tests across 43 files, harness lint 0 errors. Gallery totals 1180 images / 96 widget types / 1164 preferred variants. Extension coverage unchanged 166/177; no application code, image or site changes. / 192 dodatkowe natywne zrzuty 16 typów w trzech wariantach. Każdy wykres trzy odczyty testowe, brak nietypowych wywołań i błędów. 96/96 testów celowanych, lint bez błędów. Indeks 1180 zrzutów, 96 typów, 1164 warianty; bez zmian kodu aplikacji, obrazu lub witryny.

**2027-01-02, 02:33 CET:** synchronized DEV local-only Netdata simplification 79142e7. Host tabs, picker and extra-agent editor removed at owner's request after actual local Agent returned only its own host (Cloud Space inventory is separate). Legacy metric selections remain, no Cloud connection, no remote-Agent API queries; retained prepared widget configuration-revision isolation. Existing Netdata gallery depicts the earlier host-tab design and needs a fresh native capture before release. Other extended widget scope and gallery inventory are unchanged. / Zsynchronizowano uproszczenie Netdata do lokalnego Agenta; bez zakładek, wyboru hostów i dodatkowych agentów. Mierniki zachowane, izolacja rewizji konfiguracji pozostaje. Poprzednie zrzuty Netdata wymagają odświeżenia; pozostałe widgety i indeks bez zmian.

**02:35 CET — local Netdata visual acceptance:** 83/83 focused tests passed on prep; 12 native replacement images verified across desktop editor, desktop widget and mobile expanded (EN/PL, both schemes), only local metric routes, no host tabs, and consistent fictional RX/TX values. Inventory unchanged at 1180 captures and 96 types. Earlier batch4 host-tab screenshots remain historical, not preferred. / 83/83 testów celowanych, 12 odświeżonych zrzutów lokalnego Agenta, bez zakładek; spójne wartości RX/TX, indeks bez zmian. Wcześniejsze zrzuty partii 4 pozostają archiwalne.

**02:39 CET — full integrated local rerun:** 3112/3112 tests passed across 743 files after the local-only Netdata update, excluding only the two previously documented sandbox-dependent baseline suites (`caddy-export.test.js`, `uptime.test.js`), not weakening tests. No production service acceptance implied. / Pełna lokalna regresja po zmianie Netdata: 3112/3112 testów, 743 pliki; wyłącznie dwa wcześniej opisane wyjątki środowiskowe, bez osłabiania testów. Nie oznacza odbioru produkcyjnego.

**02:45 CET — typography hotfix / poprawka typografii:** synchronized DEV f878c00 into preparation. Shared native counter grid typography now centers label and value, preserves localized grouped digits, fits long values/labels adaptively, and breaks compact duration between units. All 24 screenshot-inspired counter widget types tested, 16 language/theme/width scenes = 384 native layouts, zero overflow, broken numeric groups or browser errors; 33 focused DEV tests passed. Four native fixture sheets and results in `docs/counter-qa/2027-01-02`; not added to the per-widget gallery index. Earlier 1180 gallery images retain source provenance and standard typography should be refreshed before promoting to the public site. / Zsynchronizowano wspólną typografię liczników i przeprowadzono 384 kontrole natywnego układu 24 typów. Brak przepełnień, rozdzielonych liczb i błędów, 33 testy celowane. Cztery arkusze w osobnym katalogu; indeks 1180 bez zmian, starsze zrzuty przed publikacją należy odświeżyć.

**02:50 CET — full typography regression / pełna regresja typografii:** 3113/3114 tests across 743 files; only release-note EN/PL bullet parity failed. Corrected the release-note separator placement on both DEV and prep; all 9/9 language/doc tests then passed independently. No application test failed; two pre-existing sandbox-dependent suites remain excluded as above. / 3113/3114 w 743 plikach, niepowodzenie wyłącznie w parze punktów opisu wydania EN/PL. Poprawiono położenie separatora na DEV i prep, ponowne 9/9 testów dokumentacji zaliczone. Bez błędu testów aplikacji; dwa znane wyjątki środowiskowe bez zmian.

**03:05 CET — native typography refresh / odświeżenie natywnej typografii:** 220 replacement captures from three primary numbered batches plus seven preferred/specialized variants, 992 counter label/value pairs validated for alignment, overflow and intact numbers, no unexpected routes or browser errors. Gallery totals unchanged 1180/96/1164. Pinned upstream captures unchanged; prior SPDpage galleries remain historical until refreshed. / 220 zrzutów podmienionych, 992 pary licznik/etykieta sprawdzone; brak błędów. Indeks bez zmian, pozostaje odświeżenie starszych renderów SPDpage.

**2027-01-02, 03:34 CET — native typography refresh, second pass / odświeżenie typografii, druga partia:** Replaced 320 native fixture captures in numbered batches 1–2 and the media, observed-metric and knowledge gallery batches. 992 numeric value/label pairs checked for centered alignment, intact numeric groups and horizontal fit; all expected routes, no unexpected or browser errors; three observations per selected metric-history series. EN/PL × dark/light; pinned Homepage unchanged. Gallery remains 1180 captures/96 types/1164 preferred variants. / Podmieniono 320 natywnych zrzutów partii 1–2, multimediów, mierników i wiedzy. Sprawdzono 992 pary licznik/etykieta, bez przepełnienia czy rozdzielonych liczb; wszystkie trasy, brak błędów, trzy obserwacje każdego wybranego wykresu. EN/PL, oba motywy; Homepage bez zmian. Indeks bez zmian.

**2027-01-02, 04:04 CET — third native refresh / trzecia partia odświeżenia:** 256 native infrastructure/download standard and extended captures replaced from synchronized source ca06add4, with 920 counter pairs verified and three fixture observations per enabled chart. Four preferred local Netdata editor captures also refreshed. All expected API routes, no unexpected or browser errors; checksums and index pass. All 788 preferred native variants now have post-typography source provenance; 796 counter/card replacements plus four editor replacements in the three passes (including historical variants), 2904 counter pairs checked. Pinned upstream unchanged; 1180 captures / 96 types / 1164 preferred variants. / Podmieniono 256 zrzutów infrastruktury i pobierania, zweryfikowano 920 par liczników i trzy obserwacje każdego wykresu. Odświeżono cztery preferowane zrzuty edytora lokalnego Netdata. Wszystkie trasy, brak błędów; sumy kontrolne i indeks zaliczone. Wszystkie 788 preferowanych natywnych wariantów po poprawce typografii, 796 podmian kafelków i cztery edytora w trzech partiach, 2904 pary licznik/etykieta sprawdzone. Homepage bez zmian, indeks 1180/96/1164.

**2027-01-02, 04:34 CET — specialist native gallery / natywna galeria specjalistyczna:** 144 additional native fixture captures across twelve new types in SPDpage compact/expanded and pinned Homepage compact, every EN/PL × light/dark combination. 32 independently selected chart series per scene, 384 points, 368 counter checks; all expected routes, no unexpected or browser errors. 59/59 focused tests and 18/18 locale/mailcow/registry tests (overlap), zero lint errors. Six application locales now explicitly identify mailcow storage as disk usage. Code base and locale-overlay hashes recorded, fixture-only. Inventory 1324 images / 108 types / 1308 preferred variants; 166/177 extension coverage unchanged. / 144 natywne zrzuty 12 kolejnych typów, 32 serie w scenie, 384 punkty i 368 kontroli liczników. Wszystkie trasy, brak błędów; 59/59 i 18/18 testów, lint bez błędów. Jednoznaczna zajętość dysku mailcow w sześciu językach. Indeks 1324/108/1308, pokrycie funkcjonalne bez zmian. Bez publikacji.

**2027-01-02, 05:05 CET — activity and service native gallery / natywna galeria usług i aktywności:** Fifteen added native comparison types (180 captures), 41 selected chart series per scene, 492 chart points and 424 checked counter pairs; all expected routes, no unexpected or browser errors, all five privacy-sensitive types explicitly opt-in individual charts. 114/114 focused tests, 39 files, zero lint errors. Index 1504 images / 123 types / 1488 preferred variants; 166/177 extension coverage unchanged. / Piętnaście dodatkowych typów (180 zrzutów), 41 serii w scenie, 492 punkty i 424 kontrole liczników; wszystkie trasy, brak błędów. Pięć typów z danymi wrażliwymi, wykresy włączone indywidualnie. 114/114 testów, 39 plików, lint bez błędów. Indeks 1504/123/1488; pokrycie funkcjonalne bez zmian. Bez publikacji.

**2027-01-02, 05:32 CET — remaining observed-metric gallery / pozostałe mierniki:** Five additional types (60 native fixture captures); eleven selected charts per scene, 132 chart points and 152 verified counter pairs. All expected routes, no unexpected or browser errors. 33/33 focused tests (12 files), zero lint errors. Final remaining five metric-registry types covered in gallery; index 1564 images / 128 types / 1548 preferred variants; 166/177 extension coverage unchanged. / Pięć kolejnych typów (60 natywnych zrzutów), 11 serii w scenie, 132 punkty i 152 kontrole liczników. Wszystkie trasy, brak błędów. 33/33 testów (12 plików), lint bez błędów. Ostatnie typy rejestru mierników w galerii; indeks 1564/128/1548, pokrycie funkcjonalne bez zmian. Bez publikacji.

**2027-01-02, 06:08 CET — dedicated networks and backups / dedykowane sieci i kopie:** Thirteen native comparisons, 168 additional captures including 12 mobile; 412 counter and 356 row layout checks with no unexpected or browser errors. Shared extended rows corrected for overlapping details, six-language NextDNS status labels unified with detailed view. 132/132 focused tests, 13/13 and 18/18 follow-ups; full regression 3118/3120 during concurrent capture (one index suite timeout/cascading assertion), isolated rerun 25/25 without changes to tests/timeouts. 1732 images / 141 types / 1716 preferred variants; 166/177 extension coverage unchanged. Older shared-row screenshots must be refreshed before website publication. / Trzynaście porównań, 168 nowych zrzutów w tym 12 mobilnych; 412 kontroli liczników i 356 wierszy bez błędów. Naprawiono nakładające się szczegóły, ujednolicono statusy NextDNS w sześciu językach. 132/132, 13/13 i 18/18 testów; regresja 3118/3120 podczas równoległego renderowania (timeout i następna asercja), izolowana powtórka 25/25 bez zmian limitów. Indeks 1732/141/1716, pokrycie funkcjonalne bez zmian. Przed publikacją odświeżyć starsze zrzuty wspólnych wierszy; wyłącznie prep.

**2027-01-02, 06:33 CET — shared-row gallery refresh / odświeżenie wspólnych wierszy:** Re-rendered 196 native expanded cards in batches 1–5, qBittorrent's preferred narrow correction and media gallery from exact prep source 3380f5b with the shared-row wrapping fix. 736 counter checks and 648 row checks, all expected routes, no unexpected or browser errors; no changes to compact/upstream/metric or unrelated mobile views. All previously affected preferred extended captures refreshed; checksum and index verification passed. Inventory remains 1732/141/1716. / Odświeżono 196 natywnych kart rozszerzonych partii 1–5, preferowanej poprawki qBittorrent i galerii multimediów z rewizji 3380f5b po korekcie wierszy. 736 kontroli liczników i 648 wierszy, wszystkie trasy, brak błędów; standard, Homepage, mierniki i niezależne mobilne bez zmian. Wszystkie dotychczasowe dotknięte zmianą preferowane zrzuty odświeżone; sumy i indeks poprawne. Indeks 1732/141/1716.

**2027-01-02, 06:42 CET — operational telemetry gallery / galeria telemetrii:** Ten additional native comparison types (124 screenshots including four mobile Glances), 216 counter and 308 row checks; all expected routes, no unexpected or browser errors. Glances chartless compact values contained above specialized details without changing its standard view. 144/144 focused and 73/73 Glances follow-up tests; isolated full regression 3121/3121, 743 files, only two previously documented sandbox-dependent suites excluded. Index 1856/151/1840; 166/177 extension coverage unchanged. / Dziesięć kolejnych typów (124 zrzuty, w tym cztery mobilne Glances), 216 kontroli liczników i 308 wierszy, bez błędów. Kompakt Glances bez wykresu ponad szczegółami, standard bez zmian. 144/144 i 73/73 testów; izolowana regresja 3121/3121, 743 pliki, tylko dwa znane wyjątki środowiskowe. Indeks 1856/151/1840, pokrycie funkcjonalne bez zmian. Bez publikacji.

**2027-01-02, 06:45 CET — final new-widget gallery / ostatnia galeria rozbudowanych widgetów:** Five further native comparisons (60 captures), 64 checked counters, 44 rows, and separately selected quote fields verified. All expected routes, no unexpected or browser errors; 67/67 focused tests, zero lint errors. Index 1916 images / 156 types / 1900 preferred variants, including 155 catalog entries plus runtime Docker. Thus all newly prepared extensions and all previously explicit extended catalog widgets now have native fixture gallery coverage; only the 11 already-existing independent-list types and 11 intentional exceptions remain outside this gallery. Functionality stays 166/177; no live acceptance or publication. / Pięć kolejnych porównań (60 zrzutów), 64 kontrole liczników, 44 wierszy i sprawdzone niezależne pola notowań. Wszystkie trasy, brak błędów; 67/67 testów, lint bez błędów. Indeks 1916/156/1900, w tym 155 pozycji katalogu i Docker runtime. Galeria obejmuje wszystkie nowo rozbudowane oraz dotychczasowe jawne rozszerzenia; pozostaje 11 istniejących własnych list i 11 świadomych wyjątków. Funkcjonalnie nadal 166/177, bez odbioru rzeczywistych usług ani publikacji.

2027-01-02 10:06 CET: synchronized DEV hotfix `c61978f` for true vertical centering of visible counter value/label groups (remove reserved label line). Chromium text-range midpoint validated within 2 CSS px for 384 native fixture layouts; baseline 1663 displaced pairs, corrected zero failures. 27 layout/component + 9 language/documentation tests passed. Existing gallery captures predate this correction; refresh native counter variants before website publication; pinned Homepage unchanged. / Zsynchronizowano hotfix DEV `c61978f`: rzeczywiste centrowanie widocznej pary wartości i etykiety w pionie, bez rezerwy pustego wiersza. 384 układy, pomiar do 2 px CSS; przed 1663 odchylenia, po brak błędów; 27 testów układu i 9 dokumentacji/języków. Przed publikacją galerii odświeżyć natywne warianty liczników; Homepage bez zmian. Wyłącznie prep.
