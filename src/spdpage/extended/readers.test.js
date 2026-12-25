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
    expect(data.recent).toMatchObject([{ name: "Film", about: "1999" }]);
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

  it("shows every environment of Portainer", async () => {
    const url = await serve(({ url: path }) => {
      if (path.startsWith("/api/endpoints?"))
        return [
          { Id: 1, Name: "main", Type: 1, Status: 1, Snapshots: [{ StackCount: 9 }] },
          { Id: 2, Name: "away", Type: 4, Status: 2, Snapshots: [{ RunningContainerCount: 3, ContainerCount: 4 }] },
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
    expect(data.environments).toEqual([
      { id: 1, name: "main", online: true, running: 2, total: 3, stacks: 2, images: 1000 },
      { id: 2, name: "away", online: false, running: 3, total: 4, stacks: 0, images: null },
    ]);
    expect(data.troubled.map(({ name, reason }) => [name, reason])).toEqual([
      ["db", "unhealthy"],
      ["job", "stopped"],
    ]);
    expect(data.stoppedStacks).toEqual([{ id: 2, name: "old" }]);
  });
});
