**English** | [Polski](uptimekuma.pl.md) · [All added widgets](README.md)

# Uptime Kuma

The widget reads only the configured **public status page**, not the administrative API. Use the existing base URL and exact slug from `/status/<slug>`. No API key, account or write access is needed.

In SPDpage's editor, set **Extended** to enable the monitor list. **Groups to show** and **Monitors to show** accept multiple comma-separated names or numeric IDs. Match is exact and case-insensitive; a blank filter includes everything. Both filters apply together, including to compact counts. Groups without matching monitors are omitted. Monitors published in two groups are counted only once in the summary.

## All controls

| Setting | Meaning |
|---|---|
| `kumaShowGroups`, `kumaShowMonitors` | Group headings and monitor cards |
| `kumaStatus`, `kumaType`, `kumaLastCheck` | Actual current status (up/down/pending/maintenance/unknown), type and last heartbeat time |
| `kumaUptime` | Published 24-hour availability; dash if absent |
| `kumaCurrentPing`, `kumaAveragePing` | Latest response time and arithmetic mean of available pings within the selected history; actual zero is retained |
| `kumaHistoryCount` | Number of most recent heartbeat samples, 1–100 (default 30). Fewer are shown if fewer exist. |
| `kumaHistory`, `kumaChart` | Independently show status squares and latency chart with real data only; gaps are not interpolated |
| `kumaIncidents`, `kumaIncidentHistory`, `kumaMaintenance` | Active pinned incidents, optional first ten historical public incidents, and active maintenance notices with dates; these are page-wide, not filtered by monitor |
| `kumaCertificate`, `kumaTags`, `kumaUrl` | Certificate expiry and validity when published, public tags and URL only if Kuma publishes them. Unconfirmed certificate validity never implies expired. |

All switches default to on except monitor type, latency chart and incident history, which default to off. The compact widget retains Up, Down, Uptime; Pending, Maintenance and Unknown can also be selected. An active incident count appears automatically unless explicit fields are set. DOWN counts actual down monitors only; no heartbeat is UNKNOWN, not DOWN. The overall availability is the average of available 24-hour monitor values, not a weighted SLA.

```yaml
widget:
  type: uptimekuma
  url: http://uptimekuma.host.or.ip:port
  slug: statuspageslug
  extended: true
  kumaGroups: "Servers, 2"
  kumaMonitors: "NAS, 21"
  kumaHistoryCount: 100
  kumaHistory: true
  kumaChart: true
  kumaIncidentHistory: true
  fields: ["up", "down", "pending", "maintenance", "unknown", "uptime", "incident"]
```

The public GET endpoints `/api/status-page/<slug>`, `/api/status-page/heartbeat/<slug>` and (only when history is enabled) `/api/status-page/<slug>/incident-history` are verified against Uptime Kuma [v2.5.13 source](https://github.com/louislam/uptime-kuma/blob/2.5.13/server/routers/status-page-router.js). Older servers without incident history display that it is unavailable without losing monitor data. Private monitor state, credentials, heartbeat messages and private links are not fetched. SPDpage neither edits monitors nor starts tests.
