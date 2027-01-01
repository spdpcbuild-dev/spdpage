**English** | [Polski](media-details.pl.md)

# Expanded media widgets

SPDpage extends six existing Homepage widgets without replacing their compact views or saved credentials. Enable **Extended** in a widget's editor; select the individual details and the number of rows (1–10, default 5). A saved list of details replaces the defaults; each switch can be turned off. Credentials stay on the server.

| Widget | Details | Read-only application API |
| --- | --- | --- |
| Bazarr | Wanted episodes (series, episode number and title, subtitle languages) and wanted films; latest subtitle history (language, provider, score and timestamp). | [Episode wanted](https://github.com/morpheus65535/bazarr/blob/master/bazarr/api/episodes/wanted.py), [movie wanted](https://github.com/morpheus65535/bazarr/blob/master/bazarr/api/movies/wanted.py) |
| Prowlarr | Per-indexer query and grab counts, failures, RSS/authentication counts and response times. A warning marks reported failures, not an active connectivity test. | [Indexer statistics resource](https://github.com/Prowlarr/Prowlarr/blob/develop/src/Prowlarr.Api.V1/Indexers/IndexerStatsResource.cs), [statistics model](https://github.com/Prowlarr/Prowlarr/blob/develop/src/NzbDrone.Core/IndexerStats/IndexerStatistics.cs) |
| Jackett | Configured indexers, reported last-error indicator, indexer type and language. No raw tracker errors, links, tests or settings. | [Indexers controller](https://github.com/Jackett/Jackett/blob/master/src/Jackett.Server/Controllers/IndexerApiController.cs), [Indexer DTO](https://github.com/Jackett/Jackett/blob/master/src/Jackett.Common/Models/DTO/Indexer.cs) |
| Maintainerr | Handled items by media type, reclaimed bytes, reclaimable space, capacity, free space (if reported accurate), collection counts and largest collections. | [Storage metrics controller](https://github.com/maintainerr/maintainerr/blob/main/apps/server/src/modules/storage-metrics/storage-metrics.controller.ts), [response contract](https://github.com/maintainerr/maintainerr/blob/main/packages/contracts/src/storage-metrics/index.ts) |
| Tautulli | Current streams, direct play/stream and transcode counts, bandwidth and playback progress; latest playback history. User names, IPs, client IDs and session credentials are excluded. | [Official API reference](https://docs.tautulli.com/api-reference) (`get_activity`, `get_history`) |
| Kavita | Library series, files, chapters, volumes, genres, tags, people and total bytes where available. | [Stats controller](https://github.com/Kareadita/Kavita/blob/develop/Kavita.Server/Controllers/StatsController.cs), [ServerStatisticsDto](https://github.com/Kareadita/Kavita/blob/develop/Kavita.Models/DTOs/Statistics/ServerStatisticsDto.cs) |

Example (existing key remains unchanged):

```yaml
widget:
  type: bazarr
  url: http://bazarr.local
  key: "{{HOMEPAGE_VAR_BAZARR_KEY}}"
  extended: true
  showCount: 6
  mediaDetails: bazarr.missingEpisodes,bazarr.missingMovies,ext_mediaSubtitleLanguages
```

Omit `mediaDetails` to show all available sections/metrics. The special value `none` hides every extension field. The editor manages valid identifiers for each widget; `mediaDetails` does not replace the ordinary compact `fields` setting.

These widgets request already recorded statistics only, not active tests, indexer searches or cleanup commands. Jackett and Kavita use ordinary authentication where necessary. Details refresh every minute. A missing API/failed request is reported instead of fabricated data; numbers absent from optional API fields are omitted. Installed application versions may differ from the upstream contracts and require acceptance testing against the owner's running instances.
