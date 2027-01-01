import { createServer } from "http";

import { afterEach, describe, expect, it } from "vitest";

import { selectedMediaDetails } from "./media-extra-settings";
import { audiobookshelf, jellystat, komga, navidrome, romm } from "./reading-extra";

let server;
let seen;
async function serve(answer) {
  seen = [];
  server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    seen.push({
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      method: req.method,
      headers: req.headers,
    });
    const data = answer(url);
    if (typeof data === "number") res.writeHead(data).end();
    else res.end(JSON.stringify(data));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}`;
}
afterEach(() => server?.close());
const values = (section) => Object.fromEntries(section.metrics.map(({ name, value }) => [name, value]));
const sub = (data) => ({ "subsonic-response": { status: "ok", ...data } });

describe("reading and music extensions, upstream read-only contracts", () => {
  it("aggregates Audiobookshelf libraries without exposing paths, titles, people or library names by default", async () => {
    const url = await serve((path) =>
      path.pathname === "/api/libraries"
        ? {
            libraries: [
              { id: "one", name: "PRIVATE_LIBRARY", folders: [{ fullPath: "/private/path" }] },
              { id: "two", name: "Other" },
            ],
          }
        : {
            totalItems: 3,
            totalDuration: 60,
            numAudioTrack: 5,
            totalSize: 100,
            longestItems: [{ title: "PRIVATE_TITLE", duration: 20 }],
            largestItems: [{ title: "PRIVATE_TITLE", size: 50 }],
            authorsWithCount: [{ name: "PRIVATE_AUTHOR" }],
          },
    );
    const result = await audiobookshelf.read({ type: "audiobookshelf", url, key: "secret" });
    expect(values(result.sections[0])).toEqual({
      ext_readingLibraries: 2,
      ext_readingAudioTracks: 10,
      ext_readingSize: 200,
      ext_readingDuration: 120,
      ext_readingItems: 6,
    });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_|secret|private\/path/);
    expect(seen).toHaveLength(3);
    expect(seen.every(({ method, headers }) => method === "GET" && headers.authorization === "Bearer secret")).toBe(
      true,
    );
    const opted = await audiobookshelf.read({
      type: "audiobookshelf",
      url,
      key: "secret",
      mediaDetails: "ext_readingNamedLibraries,ext_readingLongestTitles",
    });
    expect(opted.sections[1].rows[0].name).toBe("PRIVATE_LIBRARY");
    expect(opted.sections[2].rows[0].name).toBe("PRIVATE_TITLE");
    expect(JSON.stringify(opted)).not.toMatch(/PRIVATE_AUTHOR|private\/path/);
  });
  it("does not claim complete ABS totals for failed libraries", async () => {
    const url = await serve((path) =>
      path.pathname === "/api/libraries"
        ? { libraries: [{ id: "one" }, { id: "two" }] }
        : path.pathname.includes("/two/")
          ? 403
          : { totalItems: 1, numAudioTrack: 2, totalDuration: 10, totalSize: 20 },
    );
    const result = await audiobookshelf.read({ type: "audiobookshelf", url, key: "secret" });
    expect(values(result.sections[0])).toMatchObject({
      ext_readingLibraries: 2,
      ext_readingAudioTracks: null,
      ext_readingSize: null,
    });
  });
  it("Navidrome uses exact existing Subsonic credentials and defaults to anonymous aggregate/scan status", async () => {
    const url = await serve((path) => {
      switch (path.pathname) {
        case "/rest/getMusicFolders":
          return sub({ musicFolders: { musicFolder: [{ id: 1, name: "PRIVATE_FOLDER" }] } });
        case "/rest/getNowPlaying":
          return sub({
            nowPlaying: { entry: [{ title: "PRIVATE_SONG", username: "PRIVATE_USER", path: "PRIVATE_PATH" }] },
          });
        case "/rest/getScanStatus":
          return sub({ scanStatus: { scanning: true, count: 24, folderCount: 7, error: "PRIVATE_PATH" } });
        case "/rest/getAlbumList2":
          return sub({
            albumList2: { album: [{ name: "PRIVATE_ALBUM", artist: "PRIVATE_ARTIST", songCount: 4, duration: 20 }] },
          });
        default:
          return 404;
      }
    });
    const widget = { type: "navidrome", url, user: "username", token: "token", salt: "salt" };
    const result = await navidrome.read(widget);
    expect(values(result.sections[0])).toEqual({ ext_readingLibraries: 1, ext_readingStreams: 1 });
    expect(values(result.sections[1])).toMatchObject({ ext_readingScanner: true, ext_readingScannedFiles: 24 });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_|username|token|salt/);
    expect(seen.map(({ path }) => path).sort()).toEqual(
      ["/rest/getMusicFolders", "/rest/getNowPlaying", "/rest/getScanStatus"].sort(),
    );
    expect(
      seen.every(
        ({ method, query }) => method === "GET" && query.u === "username" && query.t === "token" && query.s === "salt",
      ),
    ).toBe(true);
    const opted = await navidrome.read({ ...widget, mediaDetails: "ext_readingNewestAlbums" });
    expect(opted.sections[0].rows[0]).toMatchObject({ name: "PRIVATE_ALBUM" });
    expect(JSON.stringify(opted)).not.toContain("PRIVATE_ARTIST");
    const artist = await navidrome.read({ ...widget, mediaDetails: "ext_readingNewestAlbums,ext_readingArtists" });
    expect(artist.sections[0].rows[0].note).toBe("PRIVATE_ARTIST");
  });
  it("Jellystat aggregates daily plays and converts documented minutes; older scalar counts never invent duration", async () => {
    const url = await serve(() => ({
      libraries: [{ Id: "secret", Name: "PRIVATE_LIBRARY" }],
      stats: [
        { Key: "Dec 31, 2026", PRIVATE_LIBRARY: { count: "2", duration: "30" }, Other: { count: 3, duration: 60 } },
        { Key: "Jan 01, 2027", PRIVATE_LIBRARY: { count: 1, duration: 5 }, Other: { count: 0, duration: 0 } },
      ],
    }));
    const result = await jellystat.read({ type: "jellystat", url, key: "secret", days: 7 });
    expect(values(result.sections[0])).toEqual({ ext_readingPlays: 6, ext_readingDuration: 5700 });
    expect(result.sections[1].rows[0].name).toBe("Jan 01, 2027");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_LIBRARY");
    expect(seen[0]).toMatchObject({
      path: "/stats/getViewsOverTime",
      query: { days: "7" },
      headers: { "x-api-token": "secret" },
    });
  });
  it("Jellystat older scalar-only responses keep duration unavailable", async () => {
    const url = await serve(() => ({ libraries: [], stats: [{ Key: "Jan 01, 2027", Films: "2", Music: 1 }] }));
    const result = await jellystat.read({ type: "jellystat", url, key: "secret" });
    expect(values(result.sections[0])).toEqual({ ext_readingPlays: 3, ext_readingDuration: null });
    expect(result.sections[1].rows[0]).toMatchObject({ dateISO: "2027-01-01" });
  });
  it("Komga reports available library counts and does not request recent names before opt-in", async () => {
    const url = await serve((path) =>
      path.pathname.endsWith("/libraries")
        ? [
            { name: "PRIVATE_LIBRARY", root: "/private/root", unavailable: false },
            { name: "Other", unavailable: true },
          ]
        : path.pathname.endsWith("/series/new")
          ? { content: [{ metadata: { title: "PRIVATE_SERIES" }, booksCount: 3, url: "/private/path" }] }
          : {
              content: [
                {
                  metadata: { title: "PRIVATE_BOOK" },
                  media: { pagesCount: 30 },
                  sizeBytes: 100,
                  readProgress: { deviceName: "PRIVATE_DEVICE" },
                },
              ],
            },
    );
    const widget = { type: "komga", url, username: "user", password: "pass" };
    const result = await komga.read(widget);
    expect(values(result.sections[0])).toEqual({ ext_readingLibraries: 2, ext_readingUnavailable: 1 });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_|private\//);
    expect(seen).toHaveLength(1);
    expect(seen[0].headers.authorization).toBe("Basic dXNlcjpwYXNz");
    const opted = await komga.read({ ...widget, mediaDetails: "ext_readingRecentSeries,ext_readingRecentBooks" });
    expect(opted.sections[1].rows[0]).toMatchObject({ name: "PRIVATE_SERIES" });
    expect(opted.sections[2].rows[0]).toMatchObject({ name: "PRIVATE_BOOK" });
    expect(JSON.stringify(opted)).not.toMatch(/PRIVATE_DEVICE|private\//);
    expect(seen.slice(-2).every(({ query, method }) => query.size === "10" && method === "GET")).toBe(true);
  });
  it("RomM defaults to anonymized platforms and does not send playtime or firmware paths unless authorized", async () => {
    const url = await serve((path) =>
      path.pathname === "/api/stats"
        ? { PLATFORMS: 2, ROMS: 50, SCREENSHOTS: 2, TOTAL_FILESIZE_BYTES: 2048, PLAY_TIME_MS: 12000 }
        : [
            {
              display_name: "PRIVATE_PLATFORM",
              rom_count: 40,
              firmware_count: 2,
              fs_size_bytes: 1024,
              firmware: [{ file_name: "PRIVATE_FILE" }],
            },
            { name: "Other", rom_count: 10, fs_size_bytes: 1024 },
          ],
    );
    const widget = { type: "romm", url, key: "private" };
    const result = await romm.read(widget);
    expect(values(result.sections[0])).toEqual({
      "romm.platforms": 2,
      "romm.totalRoms": 50,
      "romm.screenshots": 2,
      "romm.totalfilesize": 2048,
    });
    expect(result.sections[1].rows[0]).toMatchObject({ name: null, nameKey: "ext_readingPlatformNumber", number: 1 });
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_|PLAY_TIME_MS|ext_readingPlayTime/);
    const opted = await romm.read({
      ...widget,
      mediaDetails: "ext_readingGamePlatforms,ext_readingNamedPlatforms,ext_readingPlayTime",
    });
    expect(opted.sections[1].rows[0].name).toBe("PRIVATE_PLATFORM");
    expect(values(opted.sections[0]).ext_readingPlayTime).toBe(12);
    expect(JSON.stringify(opted)).not.toContain("PRIVATE_FILE");
  });
  it("private options are excluded by default but explicitly selectable", () => {
    for (const [type, field] of [
      ["audiobookshelf", "ext_readingNamedLibraries"],
      ["navidrome", "ext_readingNewestAlbums"],
      ["komga", "ext_readingRecentBooks"],
      ["romm", "ext_readingNamedPlatforms"],
    ]) {
      expect(selectedMediaDetails({ type })).not.toContain(field);
      expect(selectedMediaDetails({ type, mediaDetails: field })).toEqual([field]);
    }
  });
});
