import { createServer } from "http";

import { afterEach, describe, expect, it } from "vitest";

import { bazarr, jackett, kavita, maintainerr, prowlarr, tautulli } from "./media-extra";
import { mediaExtraOptions, selectedMediaDetails } from "./media-extra-settings";

let server;
let seen;
const serve = async (answer) => {
  seen = [];
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const url = new URL(req.url, "http://localhost");
      seen.push({
        path: url.pathname,
        query: Object.fromEntries(url.searchParams),
        headers: req.headers,
        method: req.method,
        body,
      });
      const result = answer(url, req, body);
      if (typeof result === "number") res.writeHead(result).end();
      else if (result?.cookie) res.writeHead(302, { "Set-Cookie": result.cookie, Location: "/UI/Dashboard" }).end();
      else res.end(JSON.stringify(result));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}`;
};
afterEach(() => server?.close());

describe("media extension read-only contracts", () => {
  it("uses Bazarr wanted API with bounded paging and only safe display fields", async () => {
    const url = await serve((path) =>
      path.pathname.endsWith("/episodes/wanted")
        ? {
            total: 25,
            data: [
              {
                seriesTitle: "Show",
                episode_number: "1x2",
                episodeTitle: "Title",
                missing_subtitles: [{ name: "Polish" }],
                sceneName: "PRIVATE",
              },
            ],
          }
        : { total: 1, data: [{ title: "Movie", missing_subtitles: [{ code2: "en" }], sceneName: "PRIVATE" }] },
    );
    const result = await bazarr.read({
      type: "bazarr",
      url,
      key: "secret",
      mediaDetails: "bazarr.missingEpisodes,bazarr.missingMovies",
    });
    expect(result.sections[0].rows[0]).toMatchObject({
      name: "Show · 1x2 · Title",
      details: [{ name: "ext_mediaSubtitleLanguages", value: "Polish" }],
    });
    expect(result.sections[1].rows[0]).toMatchObject({
      name: "Movie",
      details: [{ name: "ext_mediaSubtitleLanguages", value: "en" }],
    });
    expect(seen).toHaveLength(2);
    expect(
      seen.every(
        (request) => request.method === "GET" && request.query.length === "10" && request.query.apikey === "secret",
      ),
    ).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE|secret/);
  });
  it("reads bounded Bazarr history without exposing private paths and keeps remaining sections if one history API is unavailable", async () => {
    const url = await serve((path) => {
      if (path.pathname.endsWith("/movies/history")) return 404;
      if (path.pathname.endsWith("/episodes/history"))
        return {
          data: [
            {
              seriesTitle: "Show",
              episode_number: "1x2",
              episodeTitle: "Title",
              language: { name: "Polish" },
              provider: "Provider",
              score: "90%",
              parsed_timestamp: "01/01/2027",
              subtitles_path: "/private/path",
            },
          ],
        };
      return { data: [], total: 0 };
    });
    const result = await bazarr.read({ type: "bazarr", url, key: "secret" });
    expect(result.sections[2].rows[0]).toMatchObject({
      name: "Show · 1x2 · Title",
      details: [
        { name: "ext_mediaSubtitleLanguages", value: "Polish" },
        { name: "ext_mediaSubtitleProvider", value: "Provider" },
        { name: "ext_mediaSubtitleScore", value: "90%" },
        { name: "ext_mediaSubtitleTimestamp", value: "01/01/2027" },
      ],
    });
    expect(result.sections[3]).toMatchObject({ title: "ext_mediaMovieHistory", problem: true });
    expect(JSON.stringify(result)).not.toContain("/private/path");
    expect(seen).toHaveLength(4);
  });
  it("reads actual Prowlarr per-indexer fields and does not fabricate a missing response time", async () => {
    const url = await serve(() => ({
      indexers: [{ indexerName: "Indexer", numberOfQueries: 14, numberOfFailedGrabs: 2, key: "SECRET" }],
    }));
    const result = await prowlarr.read({ url, key: "secret" });
    const row = result.sections[0].rows[0];
    expect(row.dot).toBe("wait");
    expect(row.metrics).toContainEqual({ name: "prowlarr.numberOfQueries", value: 14, format: "number" });
    expect(row.metrics).toContainEqual({ name: "ext_mediaResponse", value: null, format: "ms" });
    expect(JSON.stringify(result)).not.toContain("SECRET");
    expect(seen[0].path).toBe("/api/v1/indexerstats");
  });
  it("logs into password-protected Jackett and emits no cookie or raw error", async () => {
    const url = await serve((path) =>
      path.pathname === "/UI/Dashboard"
        ? { cookie: ["Auth=cookieSecret; Path=/; HttpOnly"] }
        : [
            { name: "Bad tracker", last_error: "SECRET_TOKEN=secret", site_link: "http://private" },
            { name: "Good tracker", last_error: "" },
            { name: "Unknown" },
          ],
    );
    const result = await jackett.read({ url, key: "secret", password: "pass&word" });
    expect(seen[0]).toMatchObject({ method: "POST", body: "password=pass%26word" });
    expect(seen[1]).toMatchObject({
      method: "GET",
      headers: { cookie: "Auth=cookieSecret" },
      query: { configured: "true", apikey: "secret" },
    });
    expect(result.sections[0].rows.map((entry) => entry.dot)).toEqual(["bad", "good", undefined]);
    expect(JSON.stringify(result)).not.toMatch(/SECRET_TOKEN|private|cookieSecret|pass&word/);
  });
  it("shows Maintainerr top collection and hides inaccurate volume capacity", async () => {
    const url = await serve(() => ({
      cleanupTotals: { itemsHandled: 9, bytesHandled: 100 },
      totals: { totalSpace: 1024, freeSpace: 64, accurateTotalSpace: false },
      topCollections: [
        { title: "Old films", mediaCount: 2, totalSizeBytes: 30, isActive: true, internalPath: "/private/path" },
      ],
    }));
    const result = await maintainerr.read({ url });
    expect(result.sections[0].metrics).toContainEqual({
      name: "maintainerr.totalCapacity",
      value: null,
      format: "bytes",
    });
    expect(result.sections[0].metrics).toContainEqual({ name: "ext_mediaBytesHandled", value: 100, format: "bytes" });
    expect(result.sections[1].rows[0]).toMatchObject({ name: "Old films", dot: "good" });
    expect(JSON.stringify(result)).not.toContain("/private/path");
    expect(seen[0].path).toBe("/api/storage-metrics");
  });
  it("uses Tautulli documented activity and history with no user names or IP addresses", async () => {
    const url = await serve((path) => ({
      response: {
        result: "success",
        data:
          path.searchParams.get("cmd") === "get_activity"
            ? {
                stream_count: "1",
                stream_count_direct_play: 1,
                sessions: [
                  {
                    title: "Film",
                    duration: "100000",
                    view_offset: "25000",
                    friendly_name: "PRIVATE_USER",
                    ip_address: "127.0.0.2",
                  },
                ],
              }
            : { data: [{ full_title: "Previous film", date: 1700000000, user: "PRIVATE_USER" }] },
      },
    }));
    const result = await tautulli.read({ url, key: "secret" });
    expect(result.sections[0].rows[0]).toMatchObject({ name: "Film", progress: 25 });
    expect(result.sections[1].rows[0]).toMatchObject({ name: "Previous film", timestamp: 1700000000 });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_USER|127\.0\.0\.2/);
    expect(seen.find(({ query }) => query.cmd === "get_history").query.length).toBe("10");
    expect(seen.every(({ method }) => method === "GET")).toBe(true);
  });
  it("preserves Kavita authentication and selects verified server statistics", async () => {
    const url = await serve((path) =>
      path.pathname === "/api/Account/login"
        ? { token: "PRIVATE_TOKEN" }
        : {
            chapterCount: 100,
            volumeCount: 10,
            seriesCount: 5,
            totalFiles: 50,
            totalSize: 1024,
            totalGenres: 4,
            totalTags: 3,
            totalPeople: 8,
          },
    );
    const result = await kavita.read({ url, username: "admin", password: "secret" });
    expect(seen[0].method).toBe("POST");
    expect(JSON.parse(seen[0].body)).toEqual({ username: "admin", password: "secret", apiKey: "" });
    expect(seen[1]).toMatchObject({
      path: "/api/Stats/server/stats",
      method: "GET",
      headers: { authorization: "Bearer PRIVATE_TOKEN" },
    });
    expect(result.sections[0].metrics).toContainEqual({ name: "ext_mediaChapters", value: 100, format: "number" });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_TOKEN|secret/);
  });
  it("does not mistake an unavailable API for an empty list", async () => {
    const url = await serve(() => 404);
    await expect(bazarr.read({ url, key: "key" })).rejects.toMatchObject({ reason: "missing" });
  });
  it("keeps all details default and supports explicitly empty or individual selections", () => {
    expect(selectedMediaDetails({ type: "kavita" })).toEqual(mediaExtraOptions.kavita);
    expect(selectedMediaDetails({ type: "kavita", mediaDetails: "none" })).toEqual([]);
    expect(selectedMediaDetails({ type: "kavita", mediaDetails: "ext_mediaVolumes,invalid" })).toEqual([
      "ext_mediaVolumes",
    ]);
  });
});
