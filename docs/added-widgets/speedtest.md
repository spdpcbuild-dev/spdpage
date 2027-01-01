**English** | [Polski](speedtest.pl.md) · [All added widgets](README.md)

# Speedtest Tracker

The compact widget shows download, upload and ping from the latest measurement. Enable the extended view to show recent measurements underneath, newest first.

## Setup

1. In Speedtest Tracker, generate an API token with the `results:read` permission.
2. Edit the SPDpage widget, use the base URL without a trailing slash, choose widget **version 2**, and enter the token.
3. Enable **Extended** and select **Number of recent measurements** from 1 to 10, in increments of one (default 5).

```yaml
widget:
  type: speedtest
  url: http://speedtest.host.or.ip
  version: 2
  key: YOUR_TOKEN
  extended: true
  showCount: 5
```

Each result shows its ID, status, server name and server ID, download/upload (Mbit/s), ping (ms), packet loss (%) and time when the API provides them. Unavailable data is displayed as a dash; failed or incomplete results remain visible. The server requests only the configured number of results via [Speedtest Tracker's results API](https://docs.speedtest-tracker.dev/api/responses/results), newest first, with the read-only token. It never requests a new test or changes any results.

The original compact widget still supports legacy widget version 1. History requires version 2, using the current Tracker API. The extended history is an SPDpage feature, not part of the original Homepage widget.
