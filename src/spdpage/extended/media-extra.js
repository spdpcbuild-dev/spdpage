import { MOST } from "./amounts";
import { json, share, words } from "./ask";
import { selectedMediaDetails } from "./media-extra-settings";

import { askLocal, baseOf } from "spdpage/gaming/local";
import { ReaderError } from "spdpage/gaming/reader";

const list = (value) => {
  if (!Array.isArray(value)) throw new ReaderError("missing");
  return value;
};
const string = (value) => (typeof value === "string" && value.trim() ? value.slice(0, 180) : null);
const number = (value) =>
  (typeof value === "number" || (typeof value === "string" && value.trim())) && Number.isFinite(Number(value))
    ? Number(value)
    : null;
const metric = (name, value, format = "number") => ({ name, value: number(value), format });
const rows = (items, transform) =>
  list(items)
    .map((item, index) => ({ id: index, ...transform(item) }))
    .filter(({ name }) => name)
    .slice(0, MOST);
const keyed = (widget, path, query = {}) =>
  json(widget, `${path}?${new URLSearchParams({ ...query, apikey: widget.key ?? "" })}`);
const missingLanguages = (item) =>
  Array.isArray(item.missing_subtitles)
    ? item.missing_subtitles
        .map((language) => string(language?.name ?? language?.code2 ?? language))
        .filter(Boolean)
        .join(", ")
    : null;

export const bazarr = {
  async read(widget) {
    const [episodes, movies] = await Promise.all(
      ["episodes", "movies"].map((kind) => keyed(widget, `/api/${kind}/wanted`, { start: "0", length: String(MOST) })),
    );
    const selected = selectedMediaDetails(widget);
    const historyList = async (kind) => {
      const title = kind === "episodes" ? "ext_mediaEpisodeHistory" : "ext_mediaMovieHistory";
      try {
        const response = await keyed(widget, `/api/${kind}/history`, { start: "0", length: String(MOST) });
        return {
          title,
          rows: rows(response.data, (item) => ({
            name:
              kind === "episodes"
                ? words(string(item.seriesTitle), string(item.episode_number), string(item.episodeTitle))
                : string(item.title),
            details: [
              { name: "ext_mediaSubtitleLanguages", value: string(item.language?.name ?? item.language?.code2) },
              { name: "ext_mediaSubtitleProvider", value: string(item.provider) },
              { name: "ext_mediaSubtitleScore", value: string(item.score) },
              { name: "ext_mediaSubtitleTimestamp", value: string(item.parsed_timestamp) },
            ],
          })),
        };
      } catch (error) {
        if (!(error instanceof ReaderError)) throw error;
        return { title, problem: true };
      }
    };
    const history = await Promise.all([
      ...(selected.includes("ext_mediaEpisodeHistory") ? [historyList("episodes")] : []),
      ...(selected.includes("ext_mediaMovieHistory") ? [historyList("movies")] : []),
    ]);
    return {
      sections: [
        {
          title: "bazarr.missingEpisodes",
          rows: rows(episodes.data, (item) => ({
            name: words(string(item.seriesTitle), string(item.episode_number), string(item.episodeTitle)),
            details: [{ name: "ext_mediaSubtitleLanguages", value: missingLanguages(item) }],
          })),
        },
        {
          title: "bazarr.missingMovies",
          rows: rows(movies.data, (item) => ({
            name: string(item.title),
            details: [{ name: "ext_mediaSubtitleLanguages", value: missingLanguages(item) }],
          })),
        },
        ...history,
      ],
    };
  },
};

export const prowlarr = {
  async read(widget) {
    const data = await keyed(widget, "/api/v1/indexerstats");
    return {
      sections: [
        {
          title: "ext_mediaIndexers",
          rows: rows(data.indexers, (item) => ({
            name: string(item.indexerName),
            dot: number(item.numberOfFailedQueries) > 0 || number(item.numberOfFailedGrabs) > 0 ? "wait" : undefined,
            metrics: [
              metric("prowlarr.numberOfQueries", item.numberOfQueries),
              metric("prowlarr.numberOfGrabs", item.numberOfGrabs),
              metric("prowlarr.numberOfFailQueries", item.numberOfFailedQueries),
              metric("prowlarr.numberOfFailGrabs", item.numberOfFailedGrabs),
              metric("ext_mediaResponse", item.averageResponseTime, "ms"),
              metric("ext_mediaGrabResponse", item.averageGrabResponseTime, "ms"),
              metric("ext_mediaRssQueries", item.numberOfRssQueries),
              metric("ext_mediaAuthQueries", item.numberOfAuthQueries),
              metric("ext_mediaFailedRss", item.numberOfFailedRssQueries),
              metric("ext_mediaFailedAuth", item.numberOfFailedAuthQueries),
            ],
          })),
        },
      ],
    };
  },
};

export const maintainerr = {
  async read(widget) {
    const data = await json(widget, "/api/storage-metrics");
    if (!data || (!data.cleanupTotals && !data.collectionSummary && !data.totals)) throw new ReaderError("missing");
    return {
      sections: [
        {
          title: "ext_mediaCleanup",
          metrics: [
            metric("maintainerr.itemsHandled", data.cleanupTotals?.itemsHandled),
            metric("maintainerr.episodesHandled", data.cleanupTotals?.episodesHandled),
            metric("maintainerr.moviesHandled", data.cleanupTotals?.moviesHandled),
            metric("maintainerr.showsHandled", data.cleanupTotals?.showsHandled),
            metric("maintainerr.seasonsHandled", data.cleanupTotals?.seasonsHandled),
            metric(
              "maintainerr.reclaimable",
              data.collectionSummary?.activeSizeBytes,
              data.collectionSummary?.reclaimableUsingFallback ? "estimatedBytes" : "bytes",
            ),
            metric(
              "maintainerr.movieReclaimable",
              data.collectionSummary?.movieSizeBytes,
              data.collectionSummary?.reclaimableUsingFallback ? "estimatedBytes" : "bytes",
            ),
            metric(
              "maintainerr.showReclaimable",
              data.collectionSummary?.showSizeBytes,
              data.collectionSummary?.reclaimableUsingFallback ? "estimatedBytes" : "bytes",
            ),
            metric(
              "maintainerr.totalCapacity",
              data.totals?.accurateTotalSpace === false ? null : data.totals?.totalSpace,
              "bytes",
            ),
            metric("ext_mediaFree", data.totals?.accurateTotalSpace === false ? null : data.totals?.freeSpace, "bytes"),
            metric("ext_mediaBytesHandled", data.cleanupTotals?.bytesHandled, "bytes"),
            metric("ext_mediaCollections", data.collectionSummary?.totalCollectionCount),
            metric("ext_mediaReclaimableCount", data.collectionSummary?.reclaimableCount),
            metric("ext_mediaInactiveCount", data.collectionSummary?.inactiveCount),
          ],
        },
        ...(Array.isArray(data.topCollections)
          ? [
              {
                title: "ext_mediaTopCollections",
                rows: rows(data.topCollections, (item) => ({
                  name: string(item.title),
                  dot: item.isActive === true ? "good" : item.isActive === false ? "off" : undefined,
                  metrics: [
                    metric("ext_mediaItemCount", item.mediaCount),
                    metric("ext_mediaTotalSize", item.totalSizeBytes, "bytes"),
                  ],
                })),
              },
            ]
          : []),
      ],
    };
  },
};

const tautulliGet = async (widget, cmd, query = {}) => {
  const data = await keyed(widget, "/api/v2", { cmd, ...query });
  if (data?.response?.result !== "success") throw new ReaderError("denied");
  return data.response.data;
};
export const tautulli = {
  async read(widget) {
    const [activity, history] = await Promise.all([
      tautulliGet(widget, "get_activity"),
      tautulliGet(widget, "get_history", { length: String(MOST), order_column: "date", order_dir: "desc" }),
    ]);
    return {
      sections: [
        {
          title: "ext_playing",
          metrics: [
            metric("ext_mediaStreams", activity.stream_count),
            metric("ext_mediaDirect", activity.stream_count_direct_play),
            metric("ext_mediaTranscodes", activity.stream_count_transcode),
            metric("ext_mediaDirectStream", activity.stream_count_direct_stream),
            metric("ext_mediaBandwidth", activity.total_bandwidth, "kbps"),
          ],
          rows: rows(activity.sessions, (item) => ({
            name: string(item.full_title ?? item.title),
            progress:
              number(item.view_offset) !== null && number(item.duration) > 0
                ? Math.max(0, share(number(item.view_offset), number(item.duration)))
                : null,
          })),
        },
        {
          title: "ext_mediaHistory",
          rows: rows(history.data, (item) => ({
            name: string(item.full_title ?? item.title),
            timestamp: number(item.date),
          })),
        },
      ],
    };
  },
};

export const kavita = {
  async read(widget) {
    const body =
      widget.username && widget.password
        ? { username: widget.username, password: widget.password, apiKey: "" }
        : { username: "", password: "", apiKey: widget.key ?? "" };
    const auth = await json(widget, "/api/Account/login", { body });
    if (!auth?.token) throw new ReaderError("key");
    const headers = { Authorization: `Bearer ${auth.token}` };
    const stats = await json(widget, "/api/Stats/server/stats", { headers });
    return {
      sections: [
        {
          title: "ext_mediaLibrary",
          metrics: [
            metric("kavita.seriesCount", stats.seriesCount),
            metric("kavita.totalFiles", stats.totalFiles),
            metric("ext_mediaChapters", stats.chapterCount),
            metric("ext_mediaVolumes", stats.volumeCount),
            metric("ext_mediaGenres", stats.totalGenres),
            metric("ext_mediaTags", stats.totalTags),
            metric("ext_mediaPeople", stats.totalPeople),
            metric("ext_mediaTotalSize", stats.totalSize, "bytes"),
          ],
        },
      ],
    };
  },
};

export const jackett = {
  async read(widget) {
    // Match the existing widget's optional administrator login, without sending cookies to the browser.
    let headers;
    if (widget.password) {
      const auth = await askLocal(`${baseOf(widget.url)}/UI/Dashboard`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ password: widget.password }).toString(),
      });
      const cookie = (auth.headers["set-cookie"] ?? []).map((value) => value.split(";")[0]).join("; ");
      if (!cookie) throw new ReaderError("key");
      headers = { Cookie: cookie };
    }
    const data = await json(
      widget,
      `/api/v2.0/indexers?${new URLSearchParams({
        apikey: widget.key ?? "",
        configured: "true",
      })}`,
      { headers },
    );
    return {
      sections: [
        {
          title: "ext_mediaIndexers",
          rows: rows(data, (item) => ({
            name: string(item.name),
            dot: typeof item.last_error === "string" ? (item.last_error ? "bad" : "good") : undefined,
            status:
              typeof item.last_error === "string"
                ? item.last_error
                  ? "ext_mediaError"
                  : "ext_mediaNoError"
                : undefined,
            details: [
              { name: "ext_mediaIndexerType", value: string(item.type) },
              { name: "ext_mediaIndexerLanguage", value: string(item.language) },
            ],
          })),
        },
      ],
    };
  },
};
