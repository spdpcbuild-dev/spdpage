import { MOST } from "./amounts";
import { json } from "./ask";
import { selectedMediaDetails } from "./media-extra-settings";

import { ReaderError } from "spdpage/gaming/reader";

const str = (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 180) : null);
const num = (v) =>
  (typeof v === "number" || (typeof v === "string" && v.trim())) && Number.isFinite(Number(v)) && Number(v) >= 0
    ? Number(v)
    : null;
const metric = (name, value, format = "number") => ({ name, value: num(value), format });
const stateMetric = (name, value) => ({ name, value: typeof value === "boolean" ? value : null, format: "scanState" });
const list = (v) => {
  if (!Array.isArray(v)) throw new ReaderError("missing");
  return v;
};
const sum = (values) =>
  values.length && values.every((v) => num(v) !== null)
    ? values.reduce((all, v) => all + Number(v), 0)
    : values.length === 0
      ? 0
      : null;
const rows = (items, transform) =>
  list(items)
    .map((item, index) => ({ id: index, ...transform(item, index) }))
    .filter(({ name, nameKey }) => name || nameKey)
    .slice(0, MOST);
const enabled = (widget, option) => selectedMediaDetails(widget).includes(option);
const section = (title, metrics, entries) => ({ title, metrics, ...(entries && { rows: entries }) });
const trySection = async (title, work) => {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof ReaderError)) throw error;
    return { title, problem: true };
  }
};
const bearer = (widget) => ({ Authorization: `Bearer ${widget.key ?? ""}` });
const basic = (widget) => ({
  Authorization: `Basic ${Buffer.from(`${widget.username ?? ""}:${widget.password ?? ""}`).toString("base64")}`,
});
const pathID = (id) => {
  if (typeof id !== "string" && typeof id !== "number") throw new ReaderError("missing");
  return encodeURIComponent(String(id));
};

export const audiobookshelf = {
  async read(widget) {
    const headers = bearer(widget);
    const libraries = list((await json(widget, "/api/libraries", { headers })).libraries);
    // Bound N+1 reads; never present a partial total as if it covered all libraries.
    const capped = libraries.slice(0, 20);
    const answers = await Promise.all(
      capped.map(async (library) => {
        try {
          return { library, stats: await json(widget, `/api/libraries/${pathID(library.id)}/stats`, { headers }) };
        } catch (error) {
          if (!(error instanceof ReaderError)) throw error;
          return { library, stats: null };
        }
      }),
    );
    const complete = libraries.length === capped.length && answers.every(({ stats }) => stats !== null);
    const aggregate = (field) => (complete ? sum(answers.map(({ stats }) => stats[field])) : null);
    const sections = [
      section("ext_readingSummary", [
        metric("ext_readingLibraries", libraries.length),
        metric("ext_readingAudioTracks", aggregate("numAudioTrack")),
        metric("ext_readingSize", aggregate("totalSize"), "bytes"),
        metric("ext_readingDuration", aggregate("totalDuration"), "duration"),
        metric("ext_readingItems", aggregate("totalItems")),
      ]),
    ];
    if (enabled(widget, "ext_readingNamedLibraries"))
      sections.push(
        section(
          "ext_readingNamedLibraries",
          [],
          rows(answers, ({ library, stats }) => ({
            name: str(library.name),
            metrics: [
              metric("ext_readingAudioTracks", stats?.numAudioTrack),
              metric("ext_readingSize", stats?.totalSize, "bytes"),
              metric("ext_readingDuration", stats?.totalDuration, "duration"),
              metric("ext_readingItems", stats?.totalItems),
            ],
          })),
        ),
      );
    for (const [title, key, field, format, label] of [
      ["ext_readingLongestTitles", "longestItems", "duration", "duration", "ext_readingDuration"],
      ["ext_readingLargestTitles", "largestItems", "size", "bytes", "ext_readingSize"],
    ]) {
      if (!enabled(widget, title)) continue;
      if (!complete || answers.some(({ stats }) => !Array.isArray(stats[key]))) {
        sections.push({ title, problem: true });
        continue;
      }
      const entries = answers
        .flatMap(({ stats }) => stats[key])
        .filter((item) => num(item[field]) !== null)
        .sort((a, b) => Number(b[field]) - Number(a[field]));
      sections.push(
        section(
          title,
          [],
          rows(entries, (item) => ({
            name: str(item.title),
            metrics: [metric(label, item[field], format)],
          })),
        ),
      );
    }
    return { sections };
  },
};

const subsonic = async (widget, endpoint, query = {}) => {
  const params = new URLSearchParams({
    u: widget.user ?? "",
    t: widget.token ?? "",
    s: widget.salt ?? "",
    v: "1.16.1",
    c: "spdpage",
    f: "json",
    ...query,
  });
  const result = await json(widget, `/rest/${endpoint}?${params}`);
  const answer = result?.["subsonic-response"];
  if (answer?.status !== "ok") throw new ReaderError("denied");
  return answer;
};
const optionalArray = (container, field) => {
  if (!container || typeof container !== "object") throw new ReaderError("missing");
  return container[field] === undefined ? [] : list(container[field]);
};

export const navidrome = {
  async read(widget) {
    const sections = [];
    if (enabled(widget, "ext_readingSummary")) {
      sections.push(
        await trySection("ext_readingSummary", async () => {
          const [folders, playing] = await Promise.all([
            subsonic(widget, "getMusicFolders"),
            subsonic(widget, "getNowPlaying"),
          ]);
          return section("ext_readingSummary", [
            metric("ext_readingLibraries", optionalArray(folders.musicFolders, "musicFolder").length),
            metric("ext_readingStreams", optionalArray(playing.nowPlaying, "entry").length),
          ]);
        }),
      );
    }
    if (enabled(widget, "ext_readingScanner"))
      sections.push(
        await trySection("ext_readingScanner", async () => {
          const data = (await subsonic(widget, "getScanStatus")).scanStatus;
          if (!data || typeof data.scanning !== "boolean") throw new ReaderError("missing");
          return section("ext_readingScanner", [
            stateMetric("ext_readingScanner", data.scanning),
            metric("ext_readingScannedFiles", data.count),
            metric("ext_readingScannedFolders", data.folderCount),
          ]);
        }),
      );
    if (enabled(widget, "ext_readingNewestAlbums"))
      sections.push(
        await trySection("ext_readingNewestAlbums", async () => {
          const data = (await subsonic(widget, "getAlbumList2", { type: "newest", size: String(MOST) })).albumList2;
          return section(
            "ext_readingNewestAlbums",
            [],
            rows(optionalArray(data, "album"), (item) => ({
              name: str(item.name ?? item.title),
              ...(enabled(widget, "ext_readingArtists") && { note: str(item.artist) }),
              metrics: [
                metric("ext_readingTracks", item.songCount),
                metric("ext_readingDuration", item.duration, "duration"),
              ],
            })),
          );
        }),
      );
    return { sections };
  },
};

const dayCount = (days) => (Number.isInteger(Number(days)) && Number(days) > 0 ? Math.min(365, Number(days)) : 30);
const reported = (entry, field) => {
  const values = Object.entries(entry)
    .filter(([key]) => key !== "Key")
    .map(([, value]) =>
      typeof value === "object" && value !== null ? value[field] : field === "count" ? value : null,
    );
  return values.length ? sum(values) : null;
};
export const jellystat = {
  async read(widget) {
    const headers = { "X-API-Token": widget.key ?? "" };
    const days = dayCount(widget.days);
    const response = await json(widget, `/stats/getViewsOverTime?days=${days}`, { headers });
    const data = list(response.stats)
      .map((entry) => {
        const date = str(entry.Key);
        const time = Date.parse(`${date} UTC`);
        if (!date || !Number.isFinite(time)) throw new ReaderError("missing");
        return {
          date,
          dateISO: new Date(time).toISOString().slice(0, 10),
          plays: reported(entry, "count"),
          minutes: reported(entry, "duration"),
        };
      })
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
    const sections = [
      section("ext_readingSummary", [
        metric("ext_readingPlays", sum(data.map(({ plays }) => plays))),
        metric(
          "ext_readingDuration",
          sum(data.map(({ minutes }) => minutes)) === null ? null : sum(data.map(({ minutes }) => minutes)) * 60,
          "duration",
        ),
      ]),
      section(
        "ext_readingDaily",
        [],
        rows(data, (item) => ({
          name: item.date,
          dateISO: item.dateISO,
          metrics: [
            metric("ext_readingPlays", item.plays),
            metric("ext_readingDuration", item.minutes === null ? null : item.minutes * 60, "duration"),
          ],
        })),
      ),
    ];
    return { sections };
  },
};

export const komga = {
  async read(widget) {
    const headers = widget.username && widget.password ? basic(widget) : { "X-API-Key": widget.key ?? "" };
    const libraries = list(await json(widget, "/api/v1/libraries", { headers }));
    const sections = [
      section("ext_readingSummary", [
        metric("ext_readingLibraries", libraries.length),
        metric(
          "ext_readingUnavailable",
          libraries.every(({ unavailable }) => typeof unavailable === "boolean")
            ? libraries.filter(({ unavailable }) => unavailable).length
            : null,
        ),
      ]),
    ];
    if (enabled(widget, "ext_readingNamedLibraries"))
      sections.push(
        section(
          "ext_readingNamedLibraries",
          [],
          rows(libraries, (item) => ({
            name: str(item.name),
            dot: item.unavailable === true ? "bad" : item.unavailable === false ? "good" : undefined,
          })),
        ),
      );
    if (enabled(widget, "ext_readingRecentSeries"))
      sections.push(
        await trySection("ext_readingRecentSeries", async () => {
          const page = await json(widget, `/api/v1/series/new?size=${MOST}&deleted=false`, { headers });
          return section(
            "ext_readingRecentSeries",
            [],
            rows(page.content, (item) => ({
              name: str(item.metadata?.title ?? item.name),
              metrics: [metric("ext_readingBooks", item.booksCount)],
            })),
          );
        }),
      );
    if (enabled(widget, "ext_readingRecentBooks"))
      sections.push(
        await trySection("ext_readingRecentBooks", async () => {
          const page = await json(widget, `/api/v1/books/latest?size=${MOST}`, { headers });
          return section(
            "ext_readingRecentBooks",
            [],
            rows(
              list(page.content).filter((item) => item.deleted !== true),
              (item) => ({
                name: str(item.metadata?.title ?? item.name),
                metrics: [
                  metric("ext_readingPages", item.media?.pagesCount),
                  metric("ext_readingSize", item.sizeBytes, "bytes"),
                ],
              }),
            ),
          );
        }),
      );
    return { sections };
  },
};

export const romm = {
  async read(widget) {
    const headers = widget.key ? bearer(widget) : basic(widget);
    const stats = await json(widget, "/api/stats", { headers });
    if (!stats || !Object.hasOwn(stats, "ROMS")) throw new ReaderError("missing");
    const sections = [
      section("ext_readingSummary", [
        metric("romm.platforms", stats.PLATFORMS),
        metric("romm.totalRoms", stats.ROMS),
        metric("romm.screenshots", stats.SCREENSHOTS),
        metric("romm.totalfilesize", stats.TOTAL_FILESIZE_BYTES ?? stats.FILESIZE, "bytes"),
        ...(enabled(widget, "ext_readingPlayTime")
          ? [
              metric(
                "ext_readingPlayTime",
                num(stats.PLAY_TIME_MS) === null ? null : Number(stats.PLAY_TIME_MS) / 1000,
                "duration",
              ),
            ]
          : []),
      ]),
    ];
    if (enabled(widget, "ext_readingGamePlatforms"))
      sections.push(
        await trySection("ext_readingGamePlatforms", async () => {
          const data = list(await json(widget, "/api/platforms", { headers }));
          return section(
            "ext_readingGamePlatforms",
            [],
            rows(
              [...data].sort((a, b) => (num(b.rom_count) ?? -1) - (num(a.rom_count) ?? -1)),
              (item, index) => ({
                name: enabled(widget, "ext_readingNamedPlatforms")
                  ? str(item.display_name ?? item.custom_name ?? item.name)
                  : null,
                nameKey: "ext_readingPlatformNumber",
                number: index + 1,
                metrics: [
                  metric("ext_readingGameCount", item.rom_count),
                  metric("ext_readingFirmware", item.firmware_count),
                  metric("ext_readingSize", item.fs_size_bytes, "bytes"),
                ],
              }),
            ),
          );
        }),
      );
    return { sections };
  },
};
