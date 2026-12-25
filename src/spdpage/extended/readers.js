// What the extended look of a tile adds to a widget of Homepage: what is played, posters, photos of the day.
// The widget itself, its address and its key stay as they are. Everything here only reads.
import { askLocal, baseOf, checked, jsonOf } from "spdpage/gaming/local";
import { createNetwork, HOUR, mark, MINUTE, SECOND } from "spdpage/gaming/reader";

const network = createNetwork();
export const { forget } = network;
const ITEMS = 6;

const ask = async (widget, path, { headers, body } = {}) =>
  askLocal(`${baseOf(widget.url)}${path}`, {
    headers: { Accept: "application/json", ...headers, ...(body && { "Content-Type": "application/json" }) },
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
const json = async (...parameters) => jsonOf(await ask(...parameters));
const image = async (...parameters) => checked(await ask(...parameters));

const keep = (widget, name, life, work) =>
  network.remember(`${mark(`${widget.url}|${widget.key}`)}:${name}`, life, work);

const two = (number) => String(number).padStart(2, "0");
const episode = (season, number) =>
  Number.isFinite(season) && Number.isFinite(number) ? `S${two(season)}E${two(number)}` : null;
const words = (...parts) => parts.filter(Boolean).join(" · ") || null;
const share = (part, whole) => (whole > 0 ? Math.min(100, (100 * (part ?? 0)) / whole) : null);

// --- Plex
const plexHeaders = (widget) => ({ "X-Plex-Token": widget.key ?? "" });
const plexList = async (widget, path) =>
  (await json(widget, path, { headers: plexHeaders(widget) })).MediaContainer?.Metadata ?? [];

const plexName = (item) => ({
  name: item.grandparentTitle ?? item.parentTitle ?? item.title,
  // An episode, a season or a song says more in its second line.
  about:
    item.type === "episode"
      ? words(episode(item.parentIndex, item.index), item.title)
      : item.grandparentTitle || item.parentTitle
        ? item.title
        : item.year
          ? String(item.year)
          : null,
  image: item.grandparentThumb ?? item.parentThumb ?? item.thumb ?? null,
});

const plex = {
  async read(widget) {
    const [playing, recent] = await Promise.all([
      keep(widget, "playing", 10 * SECOND, () => plexList(widget, "/status/sessions")),
      keep(widget, "recent", 10 * MINUTE, () =>
        plexList(widget, `/library/recentlyAdded?X-Plex-Container-Start=0&X-Plex-Container-Size=${ITEMS}`),
      ),
    ]);
    return {
      playing: playing.map((item) => ({
        id: item.sessionKey ?? item.ratingKey,
        ...plexName(item),
        who: words(item.User?.title, item.Player?.title),
        paused: item.Player?.state === "paused",
        converted: Boolean(item.TranscodeSession?.videoDecision === "transcode"),
        progress: share(item.viewOffset, item.duration),
        left: item.duration > 0 ? Math.max(0, (item.duration - (item.viewOffset ?? 0)) / MINUTE) : null,
      })),
      recent: recent.slice(0, ITEMS).map((item) => ({
        id: item.ratingKey,
        ...plexName(item),
        when: item.addedAt ? new Date(item.addedAt * SECOND).toISOString() : null,
      })),
    };
  },
  image: (widget, path) =>
    image(
      widget,
      `/photo/:/transcode?${new URLSearchParams({ width: 160, height: 240, minSize: 1, upscale: 1, url: path })}`,
      { headers: { ...plexHeaders(widget), Accept: "image/*" } },
    ),
  images: /^\/library\/metadata\/\d+\/(thumb|art)\/\d+$/,
};

// --- Jellyfin and Emby
const mediaHeaders = (widget) =>
  widget.type === "emby"
    ? { "X-Emby-Token": widget.key ?? "" }
    : {
        Authorization: `MediaBrowser Token="${encodeURIComponent(widget.key ?? "")}", Client="SPDpage", Device="SPDpage", DeviceId="spdpage", Version="1"`,
      };
const mediaPath = (widget, path) => `${widget.type === "emby" ? "/emby" : ""}${path}`;
const media = (widget, path) => json(widget, mediaPath(widget, path), { headers: mediaHeaders(widget) });
const TICKS = 10_000; // in a millisecond

const mediaName = (item) => ({
  name: item.SeriesName ?? item.AlbumArtist ?? item.Name,
  about:
    item.Type === "Episode"
      ? words(episode(item.ParentIndexNumber, item.IndexNumber), item.Name)
      : item.AlbumArtist
        ? item.Name
        : item.ProductionYear
          ? String(item.ProductionYear)
          : null,
  image: item.SeriesId ?? item.AlbumId ?? item.Id ?? null,
});

const jellyfin = {
  async read(widget) {
    const wanted = new URLSearchParams({
      SortBy: "DateCreated",
      SortOrder: "Descending",
      Recursive: "true",
      IncludeItemTypes: "Movie,Episode",
      Fields: "DateCreated",
      Limit: ITEMS,
    });
    const [sessions, recent] = await Promise.all([
      keep(widget, "playing", 10 * SECOND, () => media(widget, "/Sessions")),
      // A list that the server refuses to a key does not hide what is played.
      keep(widget, "recent", 10 * MINUTE, () => media(widget, `/Items?${wanted}`)).catch(() => null),
    ]);
    return {
      playing: (Array.isArray(sessions) ? sessions : [])
        .filter(({ NowPlayingItem }) => NowPlayingItem)
        .map(({ Id, NowPlayingItem: item, PlayState, UserName, DeviceName, TranscodingInfo }) => {
          const length = item.RunTimeTicks ?? item.CurrentProgram?.RunTimeTicks;
          const at = PlayState?.PositionTicks ?? 0;
          return {
            id: Id,
            ...mediaName(item),
            who: words(UserName, DeviceName),
            paused: Boolean(PlayState?.IsPaused),
            converted: Boolean(TranscodingInfo && !TranscodingInfo.IsVideoDirect),
            progress: share(at, length),
            left: length > 0 ? Math.max(0, (length - at) / TICKS / MINUTE) : null,
          };
        }),
      recent: (recent?.Items ?? []).map((item) => ({
        id: item.Id,
        ...mediaName(item),
        when: item.DateCreated ?? null,
      })),
    };
  },
  image: (widget, id) =>
    image(widget, mediaPath(widget, `/Items/${id}/Images/Primary?maxWidth=160&maxHeight=240&quality=85`), {
      headers: { ...mediaHeaders(widget), Accept: "image/*" },
    }),
  images: /^[\da-f-]{1,40}$/i,
};

// --- Immich
const photos = (widget, path, body) =>
  json(widget, `/api${path}`, { headers: { "x-api-key": widget.key ?? "" }, body });
const day = (date) => [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join("-");

const immich = {
  async read(widget) {
    const today = day(new Date());
    return keep(widget, `day:${today}`, HOUR, async () => {
      const memories = await photos(widget, `/memories?for=${today}`).catch((error) => {
        if (["denied", "missing"].includes(error.reason)) return []; // an old Immich has no memories
        throw error;
      });
      const found = (Array.isArray(memories) ? memories : [])
        .filter(({ assets, data }) => assets?.length > 0 && data?.year)
        .sort((a, b) => b.data.year - a.data.year);
      // One photo of each year first, then more of them.
      const longest = Math.max(0, ...found.map(({ assets }) => assets.length));
      const mixed = Array.from({ length: Math.min(longest, ITEMS) }, (_, index) =>
        found.filter(({ assets }) => assets[index]).map(({ assets, data }) => ({ ...assets[index], year: data.year })),
      ).flat();
      if (mixed.length > 0) return { photos: mixed.slice(0, ITEMS).map(({ id, year }) => ({ id, image: id, year })) };
      const some = await photos(widget, "/search/random", { size: ITEMS, type: "IMAGE" });
      const list = Array.isArray(some) ? some : (some?.assets?.items ?? []);
      return {
        photos: list.slice(0, ITEMS).map(({ id, localDateTime, fileCreatedAt }) => ({
          id,
          image: id,
          year: new Date(localDateTime ?? fileCreatedAt ?? NaN).getFullYear() || null,
        })),
        random: true,
      };
    });
  },
  image: (widget, id) =>
    image(widget, `/api/assets/${id}/thumbnail?size=thumbnail`, {
      headers: { "x-api-key": widget.key ?? "", Accept: "image/*" },
    }),
  images: /^[\da-f-]{36}$/i,
};

// --- Portainer: every environment, not only the one of the widget, and the containers that need a look
const portainerGet = (widget, path) => json(widget, `/api${path}`, { headers: { "X-API-Key": widget.key ?? "" } });
const DOCKER = [1, 2, 4]; // kinds of environments that are Docker; the others are Kubernetes and Azure
const troubleOf = ({ State, Status = "" }) => {
  if (/\(unhealthy\)/.test(Status)) return "unhealthy";
  if (["restarting", "dead", "paused"].includes(State)) return State;
  return State === "running" || State === "created" ? null : "stopped";
};
const troubles = ["unhealthy", "restarting", "dead", "paused", "stopped"];

const portainer = {
  async read(widget) {
    return keep(widget, "all", 20 * SECOND, async () => {
      const [environments, stacks] = await Promise.all([
        portainerGet(widget, "/endpoints?excludeSnapshotRaw=true"),
        portainerGet(widget, "/stacks").catch(() => []),
      ]);
      const list = await Promise.all(
        (Array.isArray(environments) ? environments : []).slice(0, 10).map(async (environment) => {
          const { Id: id, Name: name, Status, Type, Snapshots } = environment;
          const snapshot = Snapshots?.[0] ?? {};
          // Fresh numbers come from Docker itself; when that fails, those Portainer noted last are still good.
          const containers = DOCKER.includes(Type)
            ? await portainerGet(widget, `/endpoints/${id}/docker/containers/json?all=1`).catch(() => null)
            : null;
          const images = DOCKER.includes(Type)
            ? await keep(widget, `images:${id}`, 10 * MINUTE, () =>
                portainerGet(widget, `/docker/${id}/dashboard`),
              ).catch(() => null)
            : null;
          const known = Array.isArray(containers) ? containers : null;
          const count = (state) => known?.filter(({ State }) => State === state).length;
          return {
            id,
            name,
            online: known ? true : Status === 1,
            running: count("running") ?? snapshot.RunningContainerCount ?? null,
            total: known?.length ?? snapshot.ContainerCount ?? null,
            stacks: stacks.filter(({ EndpointId }) => EndpointId === id).length || (snapshot.StackCount ?? 0),
            images: images?.images?.size ?? null,
            troubled: (known ?? [])
              .map((container) => ({
                id: container.Id,
                name: container.Names?.[0]?.replace(/^\//, "") ?? container.Id?.slice(0, 12),
                reason: troubleOf(container),
                about: container.Status ?? null,
                place: name,
              }))
              .filter(({ reason }) => reason),
          };
        }),
      );
      const troubled = list
        .flatMap((environment) => environment.troubled)
        .sort((a, b) => troubles.indexOf(a.reason) - troubles.indexOf(b.reason) || a.name.localeCompare(b.name));
      return {
        environments: list.map(({ troubled: own, ...environment }) => environment),
        troubled: troubled.slice(0, 8),
        stoppedStacks: stacks.filter(({ Status }) => Status === 2).map(({ Id, Name }) => ({ id: Id, name: Name })),
      };
    });
  },
};

export const readers = { plex, jellyfin, emby: jellyfin, immich, portainer };
