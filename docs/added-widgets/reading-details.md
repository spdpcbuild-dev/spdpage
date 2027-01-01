**English** | [Polski](reading-details.pl.md)

# Expanded reading, music and game-library widgets

These are additional read-only views. The compact settings and existing URL and credentials remain independent. Choose Extended in the widget editor, save the URL/authentication, and then choose the extra fields. Lists show 1–10 rows (default 5), with individual fields independently selectable. The dashboard uses its usual responsive grid.

| Widget | Default extra view | Optional details |
| --- | --- | --- |
| Audiobookshelf | Library count, items, tracks, combined duration and size | Explicitly enable library names or longest/largest titles. |
| Navidrome | Accessible music-library count, current stream count, scan status and scanned counts | Explicitly enable newly added album names; artist names have a separate switch. |
| Jellystat | Recorded plays and playback time, recent days | Daily playback list; no library names or per-user data. Uses the existing days setting, bounded to 365 days. |
| Komga | Libraries and unavailable library count | Explicitly enable library names, recently added series or latest books. |
| RomM | Visible platform / game / screenshot totals, disk size and anonymized platform breakdown | Platform names and the authenticated account’s own aggregate play time require independent switches. |

Names and title lists are off until enabled. Raw filesystem paths, identifiers, usernames, credentials, devices and other personal fields are never included by these new extension endpoints. Absent measurement fields are omitted; an inaccessible optional endpoint is reported separately. Audiobookshelf reads at most 20 libraries per update; if more exist or a stats read fails, aggregate totals are omitted rather than presented as complete. No write, scan, playback or firmware operation is called.

## API sources

- [Audiobookshelf library statistics](https://api.audiobookshelf.org/#get-a-library-39-s-stats) — `GET /api/libraries`, `GET /api/libraries/{id}/stats`.
- [Subsonic API](https://www.subsonic.org/pages/api.jsp), [Navidrome scan implementation](https://github.com/navidrome/navidrome/blob/master/server/subsonic/library_scanning.go), [album lists](https://github.com/navidrome/navidrome/blob/master/server/subsonic/album_lists.go) — `getMusicFolders`, `getNowPlaying`, `getScanStatus`, opt-in `getAlbumList2?type=newest`.
- [Jellystat route implementation](https://github.com/CyferShepard/Jellystat/blob/main/backend/routes/stats.js), [daily-duration migration](https://github.com/CyferShepard/Jellystat/blob/main/backend/migrations/095_fs_watch_stats_over_time_include_duration.js) — `GET /stats/getViewsOverTime`. The duration is reported in minutes; older scalar counts lack duration.
- [Komga library](https://github.com/gotson/komga/blob/master/komga/src/main/kotlin/org/gotson/komga/interfaces/api/rest/LibraryController.kt), [series](https://github.com/gotson/komga/blob/master/komga/src/main/kotlin/org/gotson/komga/interfaces/api/rest/SeriesController.kt), [books](https://github.com/gotson/komga/blob/master/komga/src/main/kotlin/org/gotson/komga/interfaces/api/rest/BookController.kt) — `GET /api/v1/libraries`, opt-in `GET /api/v1/series/new`, `GET /api/v1/books/latest`.
- [RomM server stats](https://docs.romm.app/5.5.0/administration/server-stats/), [stats response](https://github.com/rommapp/romm/blob/master/backend/endpoints/responses/stats.py), [platform response](https://github.com/rommapp/romm/blob/master/backend/endpoints/responses/platform.py) — `GET /api/stats`, `GET /api/platforms`. Platform access requires the relevant read scope.

Installation versions may differ. The contracts and mock HTTP fixtures are verified; deployment acceptance needs the running instances.
