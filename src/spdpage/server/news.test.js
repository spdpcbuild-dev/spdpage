import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { createServer } from "http";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const start = Date.UTC(2026, 0, 10, 12, 0);
const GB = 1e9;
let folder;
let server;
let base;
let answers;

const host = (used, online = true) => ({
  name: "Server",
  online,
  disks: online ? [{ path: "/data", name: "Films", used: used * GB, total: 1000 * GB }] : [],
});

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  writeFileSync(join(folder, "settings.yaml"), "title: Home\n");
  writeFileSync(join(folder, "docker.yaml"), "");
  delete globalThis.__spdpage;
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  answers = {};
  server = createServer((req, res) => {
    const [path] = req.url.split("?");
    res.statusCode = path in answers ? 200 : 404;
    res.end(JSON.stringify(answers[path] ?? {}));
  });
  await new Promise((done) => {
    server.listen(0, "127.0.0.1", done);
  });
  base = `http://127.0.0.1:${server.address().port}`;
  const tile = (type) => ({ [type]: { widget: { type, url: `${base}/${type}`, key: "x" } } });
  writeFileSync(
    join(folder, "services.yaml"),
    JSON.stringify([{ Media: ["sonarr", "radarr", "seerr", "portainer"].map(tile) }]),
  );
});

afterEach(async () => {
  await new Promise((done) => {
    server.close(done);
    server.closeAllConnections();
  });
  vi.unstubAllEnvs();
  delete globalThis.__spdpage;
  rmSync(folder, { recursive: true, force: true });
});

describe("news", () => {
  it("tells what came, how disks changed and which breaks are over", async () => {
    const { newsSince, recordDisks, watchHostBreaks } = await import("./news");
    answers["/sonarr/api/v3/history/since"] = [
      { eventType: "grabbed", episodeId: 9 },
      { eventType: "downloadFolderImported", episodeId: 1 },
      { eventType: "downloadFolderImported", episodeId: 1 },
      { eventType: "downloadFolderImported", episodeId: 2 },
    ];
    recordDisks([host(500)], start);
    watchHostBreaks([host(500, false)], start + 5 * MINUTE);
    watchHostBreaks([host(500)], start + 17 * MINUTE);
    // A restart of a minute is no news.
    watchHostBreaks([host(500, false)], start + 30 * MINUTE);
    watchHostBreaks([host(500)], start + 31 * MINUTE);
    const news = await newsSince(start, [host(540)], start + 8 * HOUR);
    expect(news).toEqual([
      { kind: "downloads", group: "Media", name: "sonarr", what: "episodes", count: 2 },
      {
        kind: "breaks",
        host: "Server",
        from: start + 5 * MINUTE,
        to: start + 17 * MINUTE,
        count: 1,
        minutes: 12,
      },
      { kind: "disks", host: "Server", disk: "Films", more: 40 * GB, free: 460 * GB },
    ]);
    expect(await newsSince(start, [host(502)], start + 8 * HOUR)).not.toContainEqual(
      expect.objectContaining({ kind: "disks" }),
    );
  });
});

describe("newer versions", () => {
  it("takes only what the applications say", async () => {
    answers["/sonarr/api/v3/update"] = [
      { version: "4.2", installable: true, changes: { new: ["Faster"], fixed: ["Lists"] } },
      { version: "4.1", changes: { new: ["Earlier"] } },
      { version: "4.0", installed: true, changes: { new: ["Known"] } },
    ];
    answers["/radarr/api/v3/update"] = [{ version: "5.0", installed: true, installable: false }];
    answers["/seerr/api/v1/status"] = { version: "3.0", updateAvailable: false };
    answers["/portainer/api/system/version"] = { UpdateAvailable: true, LatestVersion: "2.40", ServerVersion: "2.39" };
    const { checkUpdates, publicUpdates } = await import("./updates");
    await checkUpdates(start);
    expect(publicUpdates()).toEqual({
      '["Media","sonarr"]': {
        from: "4.0",
        to: "4.2",
        changes: ["Faster", "Lists", "Earlier"],
        link: "https://github.com/Sonarr/Sonarr/releases",
        since: start,
      },
      '["Media","portainer"]': {
        from: "2.39",
        to: "2.40",
        link: "https://github.com/portainer/portainer/releases",
        since: start,
      },
    });
    // The time it was first seen stays; an application that does not answer keeps what is known.
    delete answers["/sonarr/api/v3/update"];
    await checkUpdates(start + 7 * HOUR);
    expect(publicUpdates()['["Media","sonarr"]'].since).toBe(start);
    expect(publicUpdates()['["Media","portainer"]'].since).toBe(start);
    const { newsSince } = await import("./news");
    expect(await newsSince(start - 1, [], start + 8 * HOUR)).toContainEqual({
      kind: "updates",
      group: "Media",
      name: "sonarr",
      version: "4.2",
    });
    writeFileSync(join(folder, "spdpage", "appearance.json"), '{"updates":"hide"}');
    expect(publicUpdates()).toEqual({});
  });

  it("finds the container of a tile only when it is certain", async () => {
    const { containerOf } = await import("./updates");
    const containers = [
      { name: "media-tv", image: "lscr.io/linuxserver/sonarr:latest" },
      { name: "films-1", image: "ghcr.io/hotio/radarr@sha256:abc" },
      { name: "films-2", image: "linuxserver/radarr:5" },
      { name: "ad-guard", image: "adguard/adguardhome" },
    ];
    const of = (tile) => containerOf({ widgets: [], ...tile }, containers)?.name;
    expect(of({ name: "Series", widgets: [{ type: "sonarr" }] })).toBe("media-tv");
    expect(of({ name: "Films", widgets: [{ type: "radarr" }] })).toBeUndefined();
    expect(of({ name: "Films", container: "films-2" })).toBe("films-2");
    expect(of({ name: "AdGuard" })).toBe("ad-guard");
    expect(of({ name: "Series", container: "other", widgets: [{ type: "sonarr" }] })).toBeUndefined();
  });
});
