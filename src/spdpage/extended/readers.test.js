import { createServer } from "http";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { forget, readers } from "./readers";

let server;
let seen;
const serve = async (answer) => {
  seen = [];
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      seen.push({ url: req.url, headers: req.headers, body });
      const found = answer(req, body);
      if (typeof found === "number") res.writeHead(found).end();
      else res.end(JSON.stringify(found));
    });
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  return `http://127.0.0.1:${server.address().port}`;
};

beforeEach(() => forget());
afterEach(() => server?.close());

describe("extended tiles", () => {
  it("shows what Plex plays and what was added", async () => {
    const url = await serve(({ url: path }) => ({
      MediaContainer: {
        Metadata: path.startsWith("/status")
          ? [
              {
                sessionKey: "1",
                type: "episode",
                title: "Pilot",
                grandparentTitle: "Show",
                parentIndex: 1,
                index: 2,
                grandparentThumb: "/library/metadata/5/thumb/9",
                duration: 3_600_000,
                viewOffset: 900_000,
                User: { title: "Ann" },
                Player: { title: "TV", state: "paused" },
                TranscodeSession: { videoDecision: "transcode" },
              },
            ]
          : [
              {
                ratingKey: "7",
                type: "movie",
                title: "Film",
                year: 1999,
                thumb: "/library/metadata/7/thumb/1",
                addedAt: 1,
              },
            ],
      },
    }));
    const data = await readers.plex.read({ type: "plex", url: `${url}/`, key: "secret" });
    expect(data.playing).toEqual([
      {
        id: "1",
        name: "Show",
        about: "S01E02 · Pilot",
        image: "/library/metadata/5/thumb/9",
        who: "Ann · TV",
        paused: true,
        converted: true,
        progress: 25,
        left: 45,
      },
    ]);
    expect(data.added).toEqual({ movies: [], series: [], albums: [] });
    expect(
      seen.every(({ headers, url: path }) => headers["x-plex-token"] === "secret" && !path.includes("secret")),
    ).toBe(true);
    expect(readers.plex.images.test("/library/metadata/5/thumb/9")).toBe(true);
    for (const bad of ["/library/sections", "/library/metadata/5/thumb/9?x=1", "http://other/x"])
      expect(readers.plex.images.test(bad)).toBe(false);
  });

  it("shows what Jellyfin plays, also when the list of titles is refused", async () => {
    const url = await serve(({ url: path }) =>
      path.startsWith("/Sessions")
        ? [
            { Id: "idle" },
            {
              Id: "s",
              UserName: "Bob",
              PlayState: { PositionTicks: 6e9, IsPaused: false },
              NowPlayingItem: { Id: "m", Type: "Movie", Name: "Film", ProductionYear: 2001, RunTimeTicks: 12e9 },
            },
          ]
        : 403,
    );
    const data = await readers.jellyfin.read({ type: "jellyfin", url, key: "k" });
    expect(data).toMatchObject({
      playing: [{ name: "Film", about: "2001", progress: 50, left: 10, image: "m" }],
      recent: [],
    });
    expect(seen[0].headers.authorization).toContain('Token="k"');
    forget();
    await readers.emby.read({ type: "emby", url, key: "k" }).catch(() => {});
    expect(seen.at(-1).url).toMatch(/^\/emby\//);
    expect(seen.at(-1).headers["x-emby-token"]).toBe("k");
  });

  it("shows photos of this day, or random ones", async () => {
    const asset = (id) => ({ id, localDateTime: "2020-05-05T10:00:00Z" });
    let memories = [
      { data: { year: 2019 }, assets: [asset("a"), asset("b")] },
      { data: { year: 2023 }, assets: [asset("c")] },
    ];
    const url = await serve(({ url: path }) => (path.startsWith("/api/memories") ? memories : [asset("r")]));
    const read = () => readers.immich.read({ type: "immich", url, key: "k" });
    expect((await read()).photos.map(({ id, year }) => [id, year])).toEqual([
      ["c", 2023],
      ["a", 2019],
      ["b", 2019],
    ]);
    expect(seen[0].url).toMatch(/for=\d{4}-\d\d-\d\d$/);
    forget();
    memories = [];
    expect(await read()).toEqual({ photos: [{ id: "r", image: "r", year: 2020 }], random: true });
    forget();
    memories = 403;
    await expect(read()).rejects.toMatchObject({ reason: "key" });
  });

  it("marks films among random photos of Immich", async () => {
    const url = await serve(({ url: path }) =>
      path.startsWith("/api/memories") ? [] : [{ id: "v", type: "VIDEO", localDateTime: "2020-05-05T10:00:00Z" }],
    );
    const { photos } = await readers.immich.read({ type: "immich", url, key: "k" });
    expect(photos).toEqual([{ id: "v", image: "v", year: 2020, film: true }]);
    expect(JSON.parse(seen.at(-1).body)).toEqual({ size: 30 });
  });

  it("shows new films, series and albums of Plex apart, each from all its libraries", async () => {
    const item = (type, id, addedAt, more) => ({ ratingKey: id, type, title: `${type} ${id}`, addedAt, ...more });
    const album = { parentTitle: "Band", year: 2001, thumb: "/library/metadata/2/thumb/1", parentThumb: "/band" };
    const episode = { grandparentRatingKey: "s", grandparentTitle: "Show", parentIndex: 1 };
    const lists = {
      0: [item("movie", "7", 3, { year: 1999 })],
      1: [item("album", "1", 5, album)],
      2: [item("album", "2", 8, album)],
      3: [item("episode", "9", 9, { ...episode, index: 2 }), item("episode", "8", 8, { ...episode, index: 1 })],
    };
    const url = await serve(({ url: path }) => {
      if (path === "/library/sections")
        return {
          MediaContainer: { Directory: ["movie", "artist", "artist", "show"].map((type, key) => ({ type, key })) },
        };
      return { MediaContainer: { Metadata: lists[path.match(/sections\/(\d)\/all/)?.[1]] ?? [] } };
    });
    const read = (more) => readers.plex.read({ type: "plex", url, key: "k", ...more });
    const { added } = await read();
    expect(added.movies).toMatchObject([{ name: "movie 7", about: "1999" }]);
    expect(added.series).toMatchObject([{ name: "Show", about: "S01E02 · episode 9" }]); // one row for a series
    expect(added.albums.map(({ name }) => name)).toEqual(["album 2", "album 1"]);
    expect(added.albums[0]).toMatchObject({ about: "Band · 2001", image: "/library/metadata/2/thumb/1" });
    expect(seen.find(({ url: path }) => path.includes("sections/1/")).url).toContain("type=9&sort=addedAt:desc");
    forget();
    seen.length = 0;
    expect((await read({ showMovies: 0, showAlbums: "0" })).added).toMatchObject({ movies: [], albums: [] });
    expect(seen.filter(({ url: path }) => /sections\/[012]\//.test(path))).toEqual([]);
  });

  it("shows every environment of Portainer", async () => {
    const url = await serve(({ url: path }) => {
      if (path.startsWith("/api/endpoints?"))
        return [
          { Id: 1, Name: "main", Type: 1, Status: 1, Snapshots: [{ StackCount: 9 }] },
          { Id: 2, Name: "away", Type: 4, Status: 2, Snapshots: [{ RunningContainerCount: 3, StoppedContainerCount: 1, ContainerCount: 4 }] },
        ];
      if (path === "/api/stacks")
        return [
          { Id: 1, Name: "media", Status: 1, EndpointId: 1 },
          { Id: 2, Name: "old", Status: 2, EndpointId: 1 },
        ];
      if (path === "/api/docker/1/dashboard") return { images: { total: 5, size: 1000 } };
      if (path.startsWith("/api/endpoints/1/docker"))
        return [
          { Id: "x", Names: ["/web"], State: "running", Status: "Up 3 days" },
          { Id: "y", Names: ["/db"], State: "running", Status: "Up 3 days (unhealthy)" },
          { Id: "z", Names: ["/job"], State: "exited", Status: "Exited (1) 2 hours ago" },
        ];
      return 502;
    });
    const data = await readers.portainer.read({ type: "portainer", url, key: "k" });
    expect(data.numbers).toEqual({ running: 5, stopped: 2, total: 7 });
    expect(data.environments).toEqual([
      { id: 1, name: "main", online: true, docker: true, running: 2, stopped: 1, total: 3, stacks: 2, images: 1000 },
      { id: 2, name: "away", online: false, docker: true, running: 3, stopped: 1, total: 4, stacks: 0, images: null },
    ]);
    expect(data.troubled.map(({ name, reason }) => [name, reason])).toEqual([
      ["db", "unhealthy"],
      ["job", "stopped"],
    ]);
    expect(data.stoppedStacks).toEqual([{ id: 2, name: "old" }]);
  });

  it("counts Docker environments beyond the displayed ten but excludes Kubernetes", async () => {
    const url = await serve(({ url: path }) => {
      if (path.startsWith("/api/endpoints?"))
        return Array.from({ length: 12 }, (_, index) => ({
          Id: index + 1,
          Name: `node-${index + 1}`,
          Type: index === 11 ? 5 : 2,
          Status: 1,
          Snapshots: [{ RunningContainerCount: 100, StoppedContainerCount: 100, ContainerCount: 200 }],
        }));
      if (path.includes("/docker/containers/json"))
        return [
          { Id: "active", Names: ["/active"], State: "running" },
          { Id: "stopped", Names: ["/stopped"], State: "exited" },
        ];
      return [];
    });
    const data = await readers.portainer.read({ type: "portainer", url, key: "k" });
    expect(data.numbers).toEqual({ running: 11, stopped: 11, total: 22 });
    expect(data.environments).toHaveLength(10);
  });

  it("does not present partial container counts as the total of all environments", async () => {
    const url = await serve(({ url: path }) => {
      if (path.startsWith("/api/endpoints?"))
        return [
          { Id: 1, Name: "main", Type: 1, Status: 1 },
          { Id: 2, Name: "offline", Type: 2, Status: 2, Snapshots: [{ ContainerCount: 5 }] },
        ];
      if (path.startsWith("/api/endpoints/1/docker")) return [{ State: "running" }];
      if (path.startsWith("/api/endpoints/2/docker")) return 502;
      return [];
    });
    const data = await readers.portainer.read({ type: "portainer", url, key: "k" });
    expect(data.numbers).toEqual({ running: null, stopped: null, total: 6 });
  });

  it("puts a season of Sonarr into one download and shows what is coming", async () => {
    const show = { title: "Show", images: [{ coverType: "poster", url: "/base/MediaCover/5/poster.jpg?lastWrite=1" }] };
    const entry = (id, number, more) => ({
      id,
      downloadId: "A",
      size: 100,
      sizeleft: 40,
      timeleft: "00:10:05",
      status: "downloading",
      series: show,
      episode: { seasonNumber: 1, episodeNumber: number, title: "Part" },
      ...more,
    });
    const url = await serve(({ url: path }) =>
      path.startsWith("/api/v3/queue")
        ? { records: [entry(1, 2), entry(2, 1), entry(3, 9, { downloadId: "B", trackedDownloadStatus: "warning" })] }
        : [
            {
              id: 8,
              title: "Later",
              seasonNumber: 2,
              episodeNumber: 3,
              airDateUtc: "2030-01-02T20:00:00Z",
              series: show,
            },
          ],
    );
    const widget = { type: "sonarr", url, key: "k" };
    const data = await readers.sonarr.read(widget);
    expect(data.downloads).toEqual([
      { id: 3, name: "Show", about: "S01E09 · Part", image: "5/poster.jpg", state: "stuck", progress: 60, left: null },
      {
        id: 1,
        name: "Show",
        about: "S01E01–S01E02",
        image: "5/poster.jpg",
        state: "downloading",
        progress: 60,
        left: 605,
      },
    ]);
    expect(data.upcoming).toMatchObject([
      { name: "Show", about: "S02E03 · Later", image: "5/poster.jpg", clock: true, ready: false },
    ]);
    expect(seen.every(({ headers, url: path }) => headers["x-api-key"] === "k" && !path.includes("apikey"))).toBe(true);
    await readers.sonarr.image(widget, "5/poster.jpg");
    expect(seen.at(-1).url).toBe("/api/v3/mediacover/5/poster-250.jpg");
    expect(readers.sonarr.images.test("5/poster.jpg")).toBe(true);
    for (const bad of ["../5/poster.jpg", "5/fanart.jpg", "5/poster.jpg?x"])
      expect(readers.sonarr.images.test(bad)).toBe(false);
  });

  it("takes the nearest coming date of a film and survives without a calendar", async () => {
    let calendar = [
      { id: 1, title: "Film", inCinemas: "2001-01-01T00:00:00Z", digitalRelease: "2090-02-01T00:00:00Z" },
      { id: 2, title: "Past", inCinemas: "2001-01-01T00:00:00Z" },
    ];
    const url = await serve(({ url: path }) => (path.startsWith("/api/v3/queue") ? { records: [] } : calendar));
    const widget = { type: "radarr", url, key: "k" };
    expect((await readers.radarr.read(widget)).upcoming).toMatchObject([{ id: 1, release: "digital" }]);
    forget();
    calendar = 500;
    expect(await readers.radarr.read(widget)).toEqual({ downloads: [], upcoming: [] });
  });

  it("shows albums of Lidarr with their covers", async () => {
    const images = [{ coverType: "cover", url: "/MediaCover/Albums/7/cover.png" }];
    const url = await serve(({ url: path }) =>
      path.startsWith("/api/v1/queue")
        ? {
            records: [
              { id: 1, title: "x", status: "queued", artist: { artistName: "Band" }, album: { title: "LP", images } },
            ],
          }
        : [{ id: 7, title: "Next", releaseDate: "2090-01-01T00:00:00Z", artist: { artistName: "Band" }, images }],
    );
    const widget = { type: "lidarr", url, key: "k" };
    const data = await readers.lidarr.read(widget);
    expect(data.downloads).toMatchObject([{ name: "Band", about: "LP", image: "7/cover.png", state: "queued" }]);
    expect(data.upcoming).toMatchObject([{ name: "Band", about: "Next", ready: false }]);
    await readers.lidarr.image(widget, "7/cover.png");
    expect(seen.at(-1).url).toBe("/api/v1/mediacover/album/7/cover-250.png");
  });

  it("lists requests of Seerr with titles, states and those who asked", async () => {
    const request = (id, status, media, more) => ({
      id,
      status,
      type: "movie",
      media: { tmdbId: id, status: media },
      requestedBy: { displayName: "Ann", email: "private" },
      ...more,
    });
    const url = await serve(({ url: path }) => {
      if (path.includes("filter=pending")) return { pageInfo: { results: 9 }, results: [request(1, 1, 2)] };
      if (path.startsWith("/api/v1/request"))
        return {
          results: [
            request(1, 1, 2),
            request(2, 2, 3),
            request(3, 5, 5),
            request(4, 3, 1),
            request(5, 2, 4, { type: "tv", seasons: [{ seasonNumber: 2 }, { seasonNumber: 1 }] }),
          ],
        };
      if (path === "/api/v1/tv/5") return { name: "Show", firstAirDate: "2020-01-01", posterPath: "/abcdef.jpg" };
      return path === "/api/v1/movie/4" ? 404 : { title: `Film ${path.at(-1)}`, releaseDate: "1999-01-01" };
    });
    const widget = { type: "seerr", url, key: "k" };
    const data = await readers.seerr.read(widget);
    expect(data.waiting).toBe(9);
    expect(data.pending).toMatchObject([{ id: 1, name: "Film 1", about: "1999", who: "Ann" }]);
    expect(data.recent.map(({ id, state }) => [id, state])).toEqual([
      [2, "working"],
      [3, "available"],
      [4, "declined"],
      [5, "partly"],
    ]);
    expect(data.recent[2].name).toBeNull();
    expect(data.recent[3]).toMatchObject({ name: "Show", about: "2020 · S1, 2", image: "abcdef.jpg" });
    expect(JSON.stringify(data)).not.toContain("private");
    await readers.seerr.image(widget, "abcdef.jpg");
    expect(seen.at(-1).url).toBe("/imageproxy/tmdb/t/p/w154/abcdef.jpg");
    expect(readers.jellyseerr).toBe(readers.seerr);
  });
});

describe("Speedtest Tracker history", () => {
  it("requests newest 1–10 measurements with the existing read token, converts bytes/s, and forwards only public tile fields", async () => {
    const url = await serve(() => ({
      data: [
        {
          id: 5314,
          status: "completed",
          download: 116468750,
          upload_bits: 308830000,
          ping: 4,
          data: {
            server: { name: "Wnet", id: 37698, ip: "192.168.10.2" },
            packetLoss: 2.13,
            timestamp: "2027-01-01T10:00:00Z",
            interface: { externalIp: "private" },
          },
        },
        { id: 5313, status: "failed", download: null, ping: null, data: null, created_at: "2027-01-01 09:00:00" },
        { id: 5312, status: "completed", download: 0, upload: 0, ping: 0, data: { packetLoss: 0 } },
      ],
    }));
    const widget = { type: "speedtest", url, version: 2, key: "secret", showCount: 2 };
    const data = await readers.speedtest.read(widget);
    const requested = new URL(seen[0].url, url);
    expect(requested.pathname).toBe("/api/v1/results");
    expect(requested.searchParams.get("sort")).toBe("-created_at");
    expect(requested.searchParams.get("page[size]")).toBe("2");
    expect(seen[0].headers.authorization).toBe("Bearer secret");
    expect(seen[0].headers.accept).toBe("application/json");
    expect(seen[0].body).toBe("");
    expect(data.results).toEqual([
      {
        id: 5314,
        status: "completed",
        name: "Wnet",
        serverId: 37698,
        download: 931750000,
        upload: 308830000,
        ping: 4,
        loss: 2.13,
        time: "2027-01-01T10:00:00Z",
      },
      {
        id: 5313,
        status: "failed",
        name: null,
        serverId: null,
        download: null,
        upload: null,
        ping: null,
        loss: null,
        time: "2027-01-01 09:00:00",
      },
    ]);
    const all = await readers.speedtest.read({ ...widget, showCount: 100 });
    expect(new URL(seen[1].url, url).searchParams.get("page[size]")).toBe("10");
    expect(all.results[2]).toMatchObject({ download: 0, upload: 0, ping: 0, loss: 0 });
    await readers.speedtest.read({ ...widget, showCount: 1 });
    expect(new URL(seen[2].url, url).searchParams.get("page[size]")).toBe("1");
  });

  it("leaves legacy widgets alone and never calls their unsupported history API", async () => {
    expect(await readers.speedtest.read({ type: "speedtest", version: 1 })).toEqual({ legacy: true, results: [] });
  });

  it("signals a denied token and handles an empty collection", async () => {
    const url = await serve((req) => (req.headers.authorization === "Bearer bad" ? 403 : { data: [] }));
    const widget = { type: "speedtest", version: 2, url };
    await expect(readers.speedtest.read({ ...widget, key: "bad" })).rejects.toMatchObject({ reason: "key" });
    await expect(readers.speedtest.read(widget)).rejects.toMatchObject({ reason: "key" });
    expect(await readers.speedtest.read({ ...widget, key: "good" })).toEqual({ results: [] });
  });
});
