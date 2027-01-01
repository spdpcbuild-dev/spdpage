**English** | [Polski](streaming-history.pl.md)

# Streaming and listening aggregate history

Four existing widgets gain individually selectable observed-history charts. They use the existing configured provider, credentials and compact requests, without adding any extra monitoring request or storing remote playback history. Missing values are gaps, not zeros.

| Widget | Extended observations | Privacy and scope |
| --- | --- | --- |
| Dispatcharr | Configured channels, active streams, total active clients, summed reported stream bitrate | Default response contains only aggregates. Existing explicitly enabled stream-name list remains available without client records, IPs, credentials or URLs. Older status responses lacking the numeric bitrate do not invent a value. |
| Tracearr | Active streams, transcodes, direct plays and total reported bitrate | Extended view defaults to the upstream summary request. Explicitly saved details/both retain the compact title list; usernames require its separate existing switch. No IP, device, identifiers or raw URLs in the extended history. The bitrate is converted from the provider's documented, rounded unit-bearing string; a dash is unknown. |
| xTeVe | Total available, active filtered and XEPG-mapped stream counts | Existing read-only status command only; no playlist URL, login token or content in the chart/browser result. The active count is the upstream filtered stream count, not the number of people watching. |
| YourSpotify | Existing interval's aggregate song count, time (seconds), and distinct artist count | Every history switch is **off by default**. Explicitly enable only desired aggregate charts. No song/artist names, IDs, individual listening sessions or history endpoints. |
| Stash | Deferred | The existing one-shot statistics API mixes storage metadata with private playback counters. No adult/media content, intimate counters or additional data is requested or charted by this batch. The existing compact widget remains unchanged. |

## Upstream contracts

- [Dispatcharr channel status implementation](https://github.com/Dispatcharr/Dispatcharr/blob/main/apps/proxy/live_proxy/channel_status.py) — existing `GET /proxy/ts/status` (client_count, avg_bitrate_kbps) and configured channel listing. Bitrate is the sum of stream bitrate readings, not multiplied by individual clients.
- [Tracearr v1 public routes](https://github.com/connorgallopo/Tracearr/blob/main/apps/server/src/routes/public.ts) and [bitrate formatter](https://github.com/connorgallopo/Tracearr/blob/main/packages/shared/src/constants.ts) — read-only `GET /api/v1/public/streams?summary=true` when aggregate mode is selected, same endpoint without summary only for legacy details.
- [xTeVe status API](https://github.com/xteve-project/xTeVe-Documentation/blob/master/en/configuration.md#api---xteve-status) — existing `POST /api/` body `{"cmd":"status"}`, a read-only command.
- [YourSpotify routes](https://github.com/Yooooomi/your_spotify/blob/master/apps/server/src/routes/spotify.ts) and [aggregate queries](https://github.com/Yooooomi/your_spotify/blob/master/apps/server/src/database/queries/stats.ts) — existing GET requests `songs_per`, `time_per`, `different_artists_per` with the configured interval; milliseconds converted to seconds for charts.

All six UI languages have field labels. Tests are offline contract fixtures. Acceptance on installed providers remains outstanding.
