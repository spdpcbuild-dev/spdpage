// Sonarr, Radarr, Lidarr and Seerr: what is downloading, what is coming and who asked for what. Only reads.
import { episode, image, ITEMS, json, keep, share, words } from "./ask";

import { checked } from "spdpage/gaming/local";
import { DAY, MINUTE, ReaderError, SECOND } from "spdpage/gaming/reader";

const keyOf = (widget) => ({ "X-Api-Key": widget.key ?? "" });

// "1.02:03:04" or "02:03:04", as .NET writes it
export function secondsOf(value) {
  const found = /^(?:(\d+)\.)?(\d+):(\d+):(\d+)/.exec(value ?? "");
  if (!found) return null;
  const [days, hours, minutes, seconds] = found.slice(1).map((part) => Number(part ?? 0));
  return ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
}

function stateOf({ status, trackedDownloadState: tracked, trackedDownloadStatus: health }) {
  const now = String(status ?? "").toLowerCase();
  if (
    ["warning", "error"].includes(String(health ?? "").toLowerCase()) ||
    ["failed", "warning", "downloadclientunavailable"].includes(now) ||
    ["importBlocked", "failedPending", "failed"].includes(tracked)
  )
    return "stuck";
  if (now === "completed") return "importing";
  return now === "downloading" ? "downloading" : "queued";
}
const states = ["stuck", "downloading", "importing", "queued"];

// The picture of a series, film or album, as the application itself keeps it: "12/poster.jpg"
function pictureOf(item, kind) {
  const url = item?.images?.find(({ coverType }) => coverType === kind)?.url ?? "";
  const [, id, type] = /\/MediaCover\/(?:Albums\/)?(\d+)\/[\w-]+\.(jpg|png|gif)/i.exec(url) ?? [];
  return id ? `${id}/${kind}.${type}` : null;
}

// Applications of one family; they differ in the version of the API and in what one entry is.
const collection = ({ version, include, queue: queueName, upcoming, days, picture, folder = "" }) => {
  const get = (widget, path, query) =>
    json(widget, `/api/${version}/${path}?${new URLSearchParams(query)}`, { headers: keyOf(widget) });
  return {
    async read(widget) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const [queue, calendar] = await Promise.all([
        keep(widget, "queue", 10 * SECOND, () => get(widget, "queue", { page: 1, pageSize: 100, ...include.queue })),
        // What is coming does not hide what is downloading.
        keep(widget, `calendar:${start.getTime()}`, 10 * MINUTE, () =>
          get(widget, "calendar", {
            start: start.toISOString(),
            end: new Date(start.getTime() + days * DAY).toISOString(),
            ...include.calendar,
          }),
        ).catch(() => []),
      ]);
      // A whole season is one download, though there is an entry for each episode.
      const downloads = Map.groupBy(queue?.records ?? [], ({ downloadId, id }) => downloadId || id);
      const list = [...downloads.values()].map((entries) => {
        const [entry] = entries;
        const state = states[Math.min(...entries.map((one) => states.indexOf(stateOf(one))))];
        return {
          id: entry.id,
          ...queueName(entries),
          state,
          progress: share(entry.size - entry.sizeleft, entry.size),
          left: state === "downloading" ? secondsOf(entry.timeleft) : null,
        };
      });
      return {
        downloads: list.sort((a, b) => states.indexOf(a.state) - states.indexOf(b.state)).slice(0, ITEMS),
        upcoming: (Array.isArray(calendar) ? calendar : [])
          .map((item) => ({ id: item.id, ready: Boolean(item.hasFile), ...upcoming(item, start) }))
          .filter(({ when }) => when)
          .sort((a, b) => a.when.localeCompare(b.when))
          .slice(0, ITEMS),
      };
    },
    image: (widget, path) =>
      image(widget, `/api/${version}/mediacover/${folder}${path.replace(".", "-250.")}`, {
        headers: { ...keyOf(widget), Accept: "image/*" },
      }),
    images: new RegExp(`^\\d{1,9}/${picture}\\.(jpg|png|gif)$`, "i"),
  };
};

const episodesOf = (entries) => {
  const known = entries.map(({ episode: item }) => item).filter(Boolean);
  if (known.length < 2) return words(episode(known[0]?.seasonNumber, known[0]?.episodeNumber), known[0]?.title);
  known.sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
  const [first, last] = [known[0], known.at(-1)];
  return `${episode(first.seasonNumber, first.episodeNumber)}–${episode(last.seasonNumber, last.episodeNumber)}`;
};

export const sonarr = collection({
  version: "v3",
  days: 14,
  picture: "poster",
  include: { queue: { includeSeries: true, includeEpisode: true }, calendar: { includeSeries: true } },
  queue: (entries) => ({
    name: entries[0].series?.title ?? entries[0].title,
    about: episodesOf(entries),
    image: pictureOf(entries[0].series, "poster"),
  }),
  upcoming: (item) => ({
    name: item.series?.title ?? item.title,
    about: words(episode(item.seasonNumber, item.episodeNumber), item.series && item.title),
    image: pictureOf(item.series, "poster"),
    when: item.airDateUtc ?? null,
    clock: true,
  }),
});

const releases = { inCinemas: "cinema", digitalRelease: "digital", physicalRelease: "disc" };

export const radarr = collection({
  version: "v3",
  days: 60,
  picture: "poster",
  include: { queue: { includeMovie: true }, calendar: {} },
  queue: ([{ movie, title }]) => ({
    name: movie?.title ?? title,
    about: movie?.year ? String(movie.year) : null,
    image: pictureOf(movie, "poster"),
  }),
  // The nearest of its dates; the calendar also returns a film for one that is past.
  upcoming(item, start) {
    const [next] = Object.keys(releases)
      .filter((name) => item[name] && new Date(item[name]) >= start)
      .sort((a, b) => item[a].localeCompare(item[b]));
    return {
      name: item.title,
      image: pictureOf(item, "poster"),
      when: item[next] ?? null,
      release: releases[next],
    };
  },
});

export const lidarr = collection({
  version: "v1",
  days: 60,
  picture: "cover",
  folder: "album/",
  include: { queue: { includeArtist: true, includeAlbum: true }, calendar: { includeArtist: true } },
  queue: ([{ artist, album, title }]) => ({
    name: artist?.artistName ?? title,
    about: album?.title,
    image: pictureOf(album, "cover"),
  }),
  upcoming: (item) => ({
    name: item.artist?.artistName ?? item.title,
    about: item.artist && item.title,
    image: pictureOf(item, "cover"),
    when: item.releaseDate ?? null,
    ready: item.statistics?.percentOfTracks === 100,
  }),
});

// --- Seerr, also under its earlier names Overseerr and Jellyseerr
const [PENDING, , DECLINED, FAILED] = [1, 2, 3, 4]; // states of a request
const [PARTLY, AVAILABLE] = [4, 5]; // states of the film or series
const requests = (widget, path) => json(widget, `/api/v1${path}`, { headers: keyOf(widget) });
const POSTER = "/t/p/w154";

function requestState({ status, is4k, media }) {
  if (status === DECLINED) return "declined";
  if (status === FAILED) return "failed";
  const found = is4k ? media?.status4k : media?.status;
  if (found === AVAILABLE) return "available";
  return found === PARTLY ? "partly" : "working";
}

async function described(widget, request) {
  const kind = request.type === "tv" ? "tv" : "movie";
  // A request holds only the number of the film; the title is asked for once a day.
  const about = await keep(widget, `${kind}:${request.media?.tmdbId}`, DAY, () =>
    requests(widget, `/${kind}/${Number(request.media?.tmdbId)}`),
  ).catch(() => ({}));
  const seasons = (request.seasons ?? []).map(({ seasonNumber }) => seasonNumber).sort((a, b) => a - b);
  return {
    id: request.id,
    name: about.title ?? about.name ?? null,
    about: words(
      (about.releaseDate ?? about.firstAirDate)?.slice(0, 4),
      kind === "tv" && seasons.length > 0 && `S${seasons.join(", ")}`,
    ),
    image: about.posterPath?.replace(/^\//, "") ?? null,
    who: request.requestedBy?.displayName ?? null,
    when: request.createdAt ?? null,
    state: requestState(request),
  };
}

export const seerr = {
  async read(widget) {
    const list = (name, query) =>
      keep(widget, name, MINUTE, () => requests(widget, `/request?${new URLSearchParams(query)}`));
    const [waiting, latest] = await Promise.all([
      list("waiting", { take: ITEMS, sort: "added", filter: "pending" }),
      list("latest", { take: 3 * ITEMS, sort: "added", filter: "all" }),
    ]);
    const all = (found) => Promise.all(found.map((request) => described(widget, request)));
    const [pending, recent] = await Promise.all([
      all(waiting?.results ?? []),
      all((latest?.results ?? []).filter(({ status }) => status !== PENDING).slice(0, ITEMS)),
    ]);
    return { pending, recent, waiting: waiting?.pageInfo?.results ?? pending.length };
  },
  // Seerr hands out posters only when it keeps pictures itself; otherwise they come from where Seerr takes them.
  async image(widget, name) {
    try {
      return await image(widget, `/imageproxy/tmdb${POSTER}/${name}`, { headers: { Accept: "image/*" } });
    } catch (error) {
      if (!(error instanceof ReaderError)) throw error;
    }
    try {
      const answer = await fetch(`https://image.tmdb.org${POSTER}/${name}`, {
        signal: AbortSignal.timeout(12 * SECOND),
      });
      return checked({
        status: answer.status,
        headers: { "content-type": answer.headers.get("content-type") },
        body: Buffer.from(await answer.arrayBuffer()),
      });
    } catch (error) {
      throw error instanceof ReaderError ? error : new ReaderError("down");
    }
  },
  images: /^[\w-]{5,80}\.(jpg|png)$/i,
};
