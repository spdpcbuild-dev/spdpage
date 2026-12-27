import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "fs";
import { createServer } from "http";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { alertKinds, alertLanguages } from "./alert-texts";

const MINUTE = 60_000;
const start = Date.UTC(2026, 0, 10, 12, 0);
let folder;
let server;
let base;
let got;
let answer;

const host = (values = {}) => ({
  name: "Server",
  online: true,
  cpu: 20,
  memoryUsed: 4,
  memoryTotal: 16,
  temperature: 50,
  warnTemperature: 80,
  warnDisk: 85,
  disks: [{ path: "/data", name: "Data", used: 50, total: 100 }],
  ...values,
});
const file = (name) => join(folder, "spdpage", name);

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  writeFileSync(join(folder, "settings.yaml"), "title: Home\n");
  delete globalThis.__spdpage;
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn(), debug: vi.fn() }) }));
  vi.doMock("utils/config/dashboard", () => ({ invalidateDashboardData: vi.fn() }));
  got = [];
  answer = 200;
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (part) => {
      body += part;
    });
    req.on("end", () => {
      got.push({ url: req.url, key: req.headers.authorization, ...JSON.parse(body) });
      res.statusCode = answer;
      res.end("{}");
    });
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

describe("readings of the last day", () => {
  it("averages five minutes, leaves gaps and forgets what is older than a day", async () => {
    const { history, record, STEP } = await import("./metrics");
    record([host({ cpu: 10 })], start);
    record([host({ cpu: 20 })], start + MINUTE);
    record([host({ online: false })], start + STEP);
    record([host()], start + 2 * STEP);
    expect(history("Server").points).toEqual([
      [start, 15, 25, 50],
      [start + STEP, null, null, null],
    ]);
    expect(JSON.parse(readFileSync(file("metrics.json"), "utf8")).hosts.Server).toHaveLength(2);
    record([host()], start + 25 * 60 * MINUTE);
    record([host()], start + 25 * 60 * MINUTE + STEP);
    expect(history("Server").points.map(([time]) => time)).toEqual([start + 25 * 60 * MINUTE]);
    expect(history("Unknown").points).toEqual([]);
  });
});

describe("notifications", () => {
  const on = () => ({ minutes: 2, ntfy: { on: true, url: base, topic: "home", token: "tk_secret" } });

  it("tells once about a problem and once when it is over", async () => {
    const { checkAlerts, saveAlerts } = await import("./alerts");
    saveAlerts(on());
    const hot = host({ temperature: 91, disks: [{ path: "/data", name: "Data", used: 96, total: 100 }] });
    await checkAlerts([hot], start);
    expect(got).toHaveLength(0);
    await checkAlerts([hot], start + MINUTE);
    await checkAlerts([hot], start + 2 * MINUTE);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ topic: "home", title: "Home", priority: 4, key: "Bearer tk_secret" });
    expect(got[0].message).toBe("Server: temperature 91°C (limit 80°C)\nServer: disk Data is 96% full (limit 85%)");
    await checkAlerts([host({ temperature: 78, disks: hot.disks })], start + 3 * MINUTE);
    expect(got).toHaveLength(1); // only just below the limit
    await checkAlerts([host({ temperature: 70, disks: hot.disks })], start + 4 * MINUTE);
    expect(got[1].message).toBe("Server: temperature is back to 70°C");
    expect(got[1].priority).toBe(3);
  });

  it("ignores a short break and keeps disk problems while a host is off", async () => {
    const { alertStatus, checkAlerts, saveAlerts } = await import("./alerts");
    saveAlerts({ ...on(), minutes: 3 });
    const off = host({ online: false, disks: [] });
    await checkAlerts([off], start);
    await checkAlerts([host()], start + MINUTE);
    await checkAlerts([off], start + 2 * MINUTE);
    await checkAlerts([off], start + 3 * MINUTE);
    expect(got).toHaveLength(0);
    await checkAlerts([off], start + 4 * MINUTE);
    expect(got[0].message).toBe("Server does not answer");
    expect(alertStatus().active).toEqual(["Server does not answer"]);
    await checkAlerts([], start + 5 * MINUTE); // the host was removed
    expect(alertStatus().active).toEqual([]);
    expect(got).toHaveLength(1);
  });

  it("sends again after a failure, and only what is switched on", async () => {
    const { alertStatus, checkAlerts, saveAlerts } = await import("./alerts");
    saveAlerts({ ...on(), minutes: 1, events: { temperature: false } });
    answer = 500;
    await checkAlerts([host({ temperature: 99, online: true })], start);
    expect(got).toHaveLength(0);
    await checkAlerts([host({ online: false })], start);
    expect(alertStatus().problem).toEqual({ ntfy: "HTTP 500" });
    answer = 200;
    await checkAlerts([host({ online: false })], start + MINUTE);
    await checkAlerts([host({ online: false })], start + 2 * MINUTE);
    expect(got).toHaveLength(2);
    expect(alertStatus().problem).toEqual({});
  });

  it("keeps the existing host filters and makes CPU and RAM thresholds opt-in", async () => {
    const { checkAlerts, saveAlerts, readAlerts } = await import("./alerts");
    saveAlerts({ ...on(), minutes: 1, events: { disk: false } });
    const busy = host({ cpu: 96, memoryUsed: 15 });
    await checkAlerts([busy], start);
    expect(got).toHaveLength(0);
    saveAlerts({ events: { cpu: true, ram: true }, thresholds: { cpu: 95, ram: "92" } });
    expect(readAlerts()).toMatchObject({ events: { disk: false, bookmark: true }, thresholds: { cpu: 95, ram: 92 } });
    await checkAlerts([busy], start + MINUTE);
    expect(got[0].message).toContain("CPU 96% (limit 95%)");
    expect(got[0].message).toContain("RAM 93% (limit 92%)");
    await checkAlerts([host({ cpu: null, memoryUsed: null })], start + 2 * MINUTE);
    expect(got).toHaveLength(1);
    saveAlerts({ events: { ram: false } });
    await checkAlerts([host()], start + 3 * MINUTE);
    expect(got[1].message).toContain("CPU back to normal");
    expect(got[1].message).not.toContain("RAM");
  });

  it("drops retries for disabled categories after restart while preserving other messages", async () => {
    const { checkAlerts, saveAlerts } = await import("./alerts");
    saveAlerts({ ...on(), minutes: 1, events: { cpu: true, ram: true } });
    answer = 500;
    const busy = host({ cpu: 99, memoryUsed: 16 });
    await checkAlerts([busy], start);
    saveAlerts({ events: { cpu: false } });
    delete globalThis.__spdpage;
    answer = 200;
    await checkAlerts([busy], start + MINUTE);
    expect(got).toHaveLength(2);
    expect(got[1].message).toContain("RAM");
    expect(got[1].message).not.toContain("CPU");
  });

  it("filters bookmark and widget messages independently including queued retries", async () => {
    const { saveAlerts, sendDiscoveryAlert, discoveryDelivery } = await import("./alerts");
    saveAlerts({ ...on(), events: { bookmark: false } });
    const make = () => ({
      name: "Photos",
      group: "Media",
      widget: "netdata",
      ...discoveryDelivery(["bookmark", "widgetAvailable"]),
    });
    const notice = make();
    await sendDiscoveryAlert("ntfy", notice);
    expect(got[0].message).toBe("Widget available: netdata");
    saveAlerts({ events: { bookmark: true, widgetAvailable: false } });
    await sendDiscoveryAlert("ntfy", notice);
    expect(got).toHaveLength(1);
    await sendDiscoveryAlert("ntfy", make());
    expect(got[1].message).toBe("Discovered: Photos\nAdded to: Media");
  });

  it("does not resend a successful Discord message when only ntfy failed", async () => {
    const { checkAlerts, saveAlerts } = await import("./alerts");
    saveAlerts({ ...on(), minutes: 1, discord: { on: true, url: "https://discord.com/api/webhooks/123/fake" } });
    const calls = [];
    vi.stubGlobal("fetch", async (url) => {
      calls.push(url);
      return new Response("{}", { status: url === base && calls.length === 1 ? 500 : 200 });
    });
    try {
      await checkAlerts([host({ online: false })], start);
      delete globalThis.__spdpage;
      await checkAlerts([host({ online: false })], start + MINUTE);
      expect(calls.filter((url) => url === base)).toHaveLength(2);
      expect(calls.filter((url) => url.includes("discord.com"))).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("never gives tokens to the browser and checks the fields", async () => {
    const { publicAlerts, readAlerts, saveAlerts, testAlert } = await import("./alerts");
    saveAlerts(on());
    expect(JSON.stringify(publicAlerts())).not.toContain("tk_secret");
    saveAlerts({ ...publicAlerts(), minutes: 7 });
    expect(readAlerts()).toMatchObject({ minutes: 7, ntfy: { token: "tk_secret" } });
    expect(statSync(file("alerts.json")).mode & 0o077).toBe(0);
    expect(() => saveAlerts({ discord: { on: true, url: "https://example.com/hook" } })).toThrow("discord.url");
    await expect(testAlert("telegram", { telegram: { token: "x", chat: "1" } })).rejects.toThrow("telegram.token");
    expect(await testAlert("ntfy", publicAlerts())).toBeNull();
    expect(got[0].message).toContain("Test message");
  });

  it("has every text in every language", () => {
    alertLanguages.forEach((language) => expect(alertKinds(language)).toEqual(alertKinds("en")));
    expect(alertLanguages).toEqual(["en", "pl", "de", "es", "fr", "it"]);
  });
});

describe("automatic backup", () => {
  it("is off at first", async () => {
    const { checkBackup, publicAutoBackup } = await import("./auto-backup");
    expect(await checkBackup(start)).toBe(false);
    expect(publicAutoBackup()).toMatchObject({ settings: { on: false, keep: 7 }, files: [] });
  });

  it("finds the latest date a backup was due", async () => {
    const { dueDate } = await import("./auto-backup");
    const daily = { every: "day", hour: 3, zone: "Europe/Warsaw", weekday: 1 };
    expect(dueDate(daily, Date.UTC(2026, 0, 10, 1, 59))).toBe("2026-01-09"); // 2:59 there
    expect(dueDate(daily, Date.UTC(2026, 0, 10, 2, 0))).toBe("2026-01-10");
    expect(dueDate({ ...daily, every: "week" }, start)).toBe("2026-01-05"); // the Monday before
  });

  it("makes one a day, keeps the wanted number and hides the password", async () => {
    const { checkBackup, publicAutoBackup, saveAutoBackup } = await import("./auto-backup");
    expect(() => saveAutoBackup({ on: true, password: "short" })).toThrow();
    saveAutoBackup({ on: true, hour: 3, keep: 2, password: "backup password", zone: "UTC" });
    const day = 24 * 60 * MINUTE;
    expect(await checkBackup(start)).toBe(true);
    expect(await checkBackup(start + MINUTE)).toBe(false);
    await checkBackup(start + day);
    await checkBackup(start + 2 * day);
    expect(readdirSync(file("backups")).sort()).toEqual(["spdpage-2026-01-11-1200.zip", "spdpage-2026-01-12-1200.zip"]);
    expect(statSync(file("backups/spdpage-2026-01-12-1200.zip")).mode & 0o077).toBe(0);
    expect(JSON.stringify(publicAutoBackup())).not.toContain("backup password");
    saveAutoBackup({ ...publicAutoBackup().settings, keep: 5 });
    const { readBackup, deleteBackup } = await import("./auto-backup");
    const { restoreBackup } = await import("./backup");
    const zip = readBackup("spdpage-2026-01-12-1200.zip");
    expect(await restoreBackup(zip, { password: "backup password", write: false })).toMatchObject({ unlocked: true });
    expect(() => readBackup("../alerts.json")).toThrow();
    deleteBackup("spdpage-2026-01-12-1200.zip");
    expect(publicAutoBackup().files).toHaveLength(1);
  });

  it("carries notification settings, their tokens only encrypted", async () => {
    const { readAlerts, saveAlerts } = await import("./alerts");
    const { createBackup, restoreBackup } = await import("./backup");
    saveAlerts({ minutes: 9, ntfy: { on: true, url: base, topic: "home", token: "tk_secret" } });
    const plain = await createBackup(null);
    const sealed = await createBackup("backup password");
    rmSync(file("alerts.json"));
    await restoreBackup(plain, { write: true });
    expect(readAlerts()).toMatchObject({ minutes: 9, ntfy: { topic: "home", token: "" } });
    await restoreBackup(sealed, { password: "backup password", write: true });
    expect(readAlerts().ntfy.token).toBe("tk_secret");
  });
});
