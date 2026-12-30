import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { createServer } from "http";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const start = Date.UTC(2026, 0, 10, 12, 0);
const look = { uptime: "show", uptimeEvery: 60, uptimeRetries: 0, uptimeRetryEvery: 20, uptimeTimeout: 1 };
let folder;
let server;
let base;
let respond;
let asked;

const services = (list) => writeFileSync(join(folder, "services.yaml"), JSON.stringify([{ Media: list }]));
const load = () => import("./uptime");

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  writeFileSync(join(folder, "settings.yaml"), "title: Home\n");
  writeFileSync(join(folder, "docker.yaml"), "");
  delete globalThis.__spdpage;
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  asked = [];
  respond = () => 200;
  server = createServer((req, res) => {
    asked.push(`${req.method} ${req.url}`);
    const status = respond(req);
    if (!status) return;
    res.statusCode = status;
    res.end();
  });
  await new Promise((done) => {
    server.listen(0, "127.0.0.1", done);
  });
  base = `http://127.0.0.1:${server.address().port}`;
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

it("asks only tiles with a widget, each at its interval, and counts a failure at once", async () => {
  services([
    { One: { href: `${base}/one`, widget: { type: "sonarr", url: base, key: "x" } } },
    { Plain: { href: `${base}/plain` } },
  ]);
  const { checkUptime, publicUptime, uptimeOf, breaksSince } = await load();
  const key = '["Media","One"]';
  await checkUptime(start, look);
  await checkUptime(start + 5000, look);
  expect(asked).toEqual(["HEAD /one"]);
  expect(publicUptime(start)).toEqual({ [key]: { beats: [[start, 1, expect.any(Number)]], day: 100, down: null } });

  respond = () => 502;
  await checkUptime(start + MINUTE, look);
  expect(asked.slice(1)).toEqual(["HEAD /one", "GET /one"]);
  expect(publicUptime(start + 5 * MINUTE)[key]).toMatchObject({ day: 50, down: 4 });
  expect(breaksSince(0)).toEqual([]);

  respond = () => 200;
  await checkUptime(start + 13 * MINUTE, look);
  const told = uptimeOf("Media", "One", start + 13 * MINUTE);
  expect(told.breaks).toEqual([[start + MINUTE, start + 13 * MINUTE]]);
  expect(told.hours).toHaveLength(24);
  expect(told.hours.at(-1)).toEqual([start, 0]);
  expect(told.hours[0][1]).toBe(3);
  expect(told.days).toHaveLength(28);
  expect(breaksSince(start)).toEqual([{ group: "Media", name: "One", from: start + MINUTE, to: start + 13 * MINUTE }]);
  // Neither addresses nor keys are written.
  expect(readFileSync(join(folder, "spdpage", "uptime.json"), "utf8")).not.toContain("127.0.0.1");
});

it("tries again as many times as chosen before it calls it a failure", async () => {
  const { note, DOWN, RETRY, UP } = await load();
  const tile = { beats: [], hours: [], breaks: [] };
  const bad = { up: false, ms: null };
  expect([1, 2, 3].map((minute) => note(tile, bad, 2, start + minute * MINUTE))).toEqual([RETRY, RETRY, DOWN]);
  expect(tile.hours).toEqual([[start, 0, 1]]);
  expect(note(tile, { up: true, ms: 4 }, 2, start + 5 * MINUTE)).toBe(UP);
  expect(tile.breaks).toEqual([[start + 3 * MINUTE, start + 5 * MINUTE]]);
  expect(note(tile, bad, 2, start + 6 * MINUTE)).toBe(RETRY);
});

it("does not wait longer than chosen and takes the next address when a name is unknown", async () => {
  const { ask, targetsOf } = await load();
  respond = () => null;
  expect(await ask([{ kind: "web", address: base }], 200)).toEqual({ up: false, ms: null });
  respond = () => 200;
  const targets = targetsOf({ href: "http://no-such-name.invalid/", widgets: [{ url: `${base}/api` }] });
  expect(targets).toHaveLength(2);
  expect(await ask(targets, 4000)).toMatchObject({ up: true });
  expect(targetsOf({ siteMonitor: "http://a", ping: "b", href: "http://c" })).toEqual([
    { kind: "web", address: "http://a" },
  ]);
});

it("forgets after a week and asks nothing when it is switched off", async () => {
  services([{ One: { href: `${base}/one`, widget: { type: "sonarr", url: base, key: "x" } } }]);
  const { checkUptime, note } = await load();
  await checkUptime(start, { ...look, uptime: "hide" });
  expect(asked).toEqual([]);
  const tile = { beats: [], hours: [[start, 5, 0]], breaks: [] };
  note(tile, { up: true, ms: 1 }, 0, start + 8 * 24 * HOUR);
  expect(tile.hours).toHaveLength(1);
});
