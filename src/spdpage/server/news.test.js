import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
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
  vi.doUnmock("widgets/dozzle/client");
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
  it("takes only what Dozzle says of the containers", async () => {
    const container = (name, newer = true) => ({
      name,
      image: `x/${name}:1`,
      newer,
      from: "4.0",
      to: "4.2",
      id: `id-${name}`,
      host: "a",
    });
    let list = [container("sonarr"), container("radarr", false), container("stranger")];
    const readDozzle = vi.fn(async () => list && { numbers: { updates: 1 }, containers: list });
    vi.doMock("widgets/dozzle/client", () => ({ readDozzle }));
    const services = JSON.parse(readFileSync(join(folder, "services.yaml"), "utf8"));
    const { checkUpdates, publicUpdates } = await import("./updates");
    // Without a Dozzle tile there is nothing to tell.
    await checkUpdates(start);
    expect(publicUpdates()).toEqual({});
    expect(readDozzle).not.toHaveBeenCalled();

    services[0].Media.push({ Logs: { href: "https://logs.example.com/", widget: { type: "dozzle", url: base } } });
    writeFileSync(join(folder, "services.yaml"), JSON.stringify(services));
    await checkUpdates(start + 10 * MINUTE);
    const known = {
      '["Media","sonarr"]': {
        from: "4.0",
        to: "4.2",
        link: "https://github.com/Sonarr/Sonarr/releases",
        open: "https://logs.example.com/container/id-sonarr",
        since: start + 10 * MINUTE,
      },
    };
    expect(publicUpdates()).toEqual(known);
    // What is known stays when Dozzle does not answer, and so does the time it was first seen.
    list = null;
    await checkUpdates(start + 20 * MINUTE);
    expect(publicUpdates()).toEqual(known);
    list = [container("sonarr")];
    await checkUpdates(start + 30 * MINUTE);
    expect(publicUpdates()).toEqual(known);
    const { newsSince } = await import("./news");
    expect(await newsSince(start, [], start + HOUR)).toContainEqual({
      kind: "updates",
      group: "Media",
      name: "sonarr",
      version: "4.2",
      open: "https://logs.example.com/container/id-sonarr",
    });
    // An address of one's own comes first; it is only in the configuration.
    writeFileSync(join(folder, "spdpage", "appearance.json"), '{"dozzleLink":"HTTPS://dozzle.example.com/"}');
    expect(publicUpdates()['["Media","sonarr"]'].open).toBe("HTTPS://dozzle.example.com/container/id-sonarr");
    writeFileSync(join(folder, "spdpage", "appearance.json"), '{"updates":"hide"}');
    expect(publicUpdates()).toEqual({});
    writeFileSync(join(folder, "spdpage", "appearance.json"), "{}");
    // The page of the settings sees every tile, also one without a certain container.
    list = [container("sonarr"), container("tv")];
    writeFileSync(
      join(folder, "spdpage", "appearance.json"),
      JSON.stringify({ updatesOf: { '["Media","radarr"]': "tv" } }),
    );
    const { updatesOverview } = await import("./updates");
    const seen = await updatesOverview();
    expect(seen).toMatchObject({ state: "ok", containers: ["sonarr", "tv"] });
    expect(seen.tiles.map(({ name, own, update }) => [name, own, update?.to])).toEqual([
      ["sonarr", "sonarr", "4.2"],
      ["radarr", null, "4.2"],
      ["seerr", null, undefined],
      ["portainer", null, undefined],
      ["Logs", null, undefined],
    ]);
    writeFileSync(join(folder, "spdpage", "appearance.json"), "{}");
    list = [container("sonarr", false)];
    await checkUpdates(start + 40 * MINUTE, true);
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
    // Chosen by hand
    const twins = [
      { name: "db", host: "a" },
      { name: "db", host: "b" },
    ];
    const chosen = (list, choice) => containerOf({ name: "Films", widgets: [] }, list, choice);
    expect(chosen(containers, "films-1")?.name).toBe("films-1");
    expect(chosen(containers, "-")).toBeUndefined();
    expect(chosen(twins, "db (b)")?.host).toBe("b");
    expect(chosen(twins, "db")).toBeUndefined();
    expect(of({ name: "Series", container: "other", widgets: [{ type: "sonarr" }] })).toBeUndefined();
  });
});
