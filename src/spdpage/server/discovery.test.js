import { chmodSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from "fs";
import { createServer } from "net";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { collectRoutes, MAX_AGE, MAX_BYTES } from "./caddy-routes.mjs";

let folder;
let source;
let listener;
let port;
const configPath = (name) => join(folder, name);
const caddy = (...hosts) => ({
  apps: {
    http: {
      servers: {
        main: {
          listen: [":443"],
          routes: hosts.map((host) => ({
            match: [{ host: [host] }],
            handle: [{ handler: "reverse_proxy", upstreams: [{ dial: `127.0.0.1:${port}` }] }],
          })),
        },
      },
    },
  },
});
const raw = (file) => readFileSync(configPath(file), "utf8");

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-discovery-"));
  source = configPath("caddy.json");
  writeFileSync(
    configPath("bookmarks.yaml"),
    "# Keep this comment\n- Media:\n    - Existing:\n        - href: https://photos.example.test\n",
  );
  writeFileSync(configPath("services.yaml"), "[]\n");
  writeFileSync(configPath("settings.yaml"), "title: Test\n");
  vi.resetModules();
  delete globalThis.__spdpage;
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.stubEnv("SPDPAGE_CADDY_CONFIG", source);
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn(), debug: vi.fn() }) }));
  vi.doMock("utils/config/dashboard", () => ({ invalidateDashboardData: vi.fn() }));
  vi.doMock("./hosts", () => ({
    hostConfigs: async () => [{ url: "http://127.0.0.1" }],
    readHosts: async () => [{ id: 0, online: true }],
  }));
  listener = createServer((socket) => socket.end());
  await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
  port = listener.address().port;
  writeFileSync(source, JSON.stringify(caddy("photos.example.test")));
});
afterEach(async () => {
  await new Promise((resolve) => listener.close(resolve));
  vi.unstubAllEnvs();
  vi.doUnmock("./hosts");
  delete globalThis.__spdpage;
  rmSync(folder, { recursive: true, force: true });
});

describe("discovery with YAML files", () => {
  it("distinguishes mount and file failures without exposing configuration or editing YAML", async () => {
    const { saveDiscovery, scanDiscovery } = await import("./discovery");
    saveDiscovery({ enabled: true, cleanup: true });
    const before = raw("bookmarks.yaml");
    const check = async (status) => {
      const result = await scanDiscovery(Date.now(), { force: true });
      expect(result.last.status).toBe(status);
      expect(result.history[0].status).toBe(status);
      expect(JSON.stringify(result)).not.toContain(folder);
      expect(raw("bookmarks.yaml")).toBe(before);
    };
    truncateSync(source, MAX_BYTES + 1);
    await check("sourceSize");
    truncateSync(source, 0);
    await check("emptySource");
    rmSync(source);
    await check("sourceMount");
    vi.stubEnv("SPDPAGE_CADDY_CONFIG", folder);
    await check("sourceMount");
  });

  it.skipIf(process.getuid?.() === 0 || process.platform === "win32")(
    "reports denied access and recovers on the next scan",
    async () => {
      const { saveDiscovery, scanDiscovery } = await import("./discovery");
      saveDiscovery({ enabled: true });
      chmodSync(source, 0);
      const denied = await scanDiscovery(Date.now(), { force: true });
      expect(denied.last.status).toBe("sourceDenied");
      expect(JSON.stringify(denied)).not.toContain(folder);
      chmodSync(source, 0o600);
      const recovered = await scanDiscovery(Date.now(), { force: true });
      expect(recovered.last.status).toBe("ok");
      expect(recovered.history[1].status).toBe("sourceDenied");
    },
  );

  it("fills only a private comment, keeps YAML comments, and permits one-click undo", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    const { revision } = await import("./config-files");
    saveDiscovery({ enabled: true });
    const first = await scanDiscovery(Date.now(), { force: true });
    expect(first.last.status).toBe("ok");
    expect(raw("bookmarks.yaml")).toContain(`comment: 127.0.0.1:${port}`);
    expect(raw("bookmarks.yaml")).toContain("# Keep this comment");
    expect(first.pending).toEqual([]);
    await discoveryAction({ action: "undoComments", revision: revision() });
    await scanDiscovery(Date.now(), { force: true });
    expect(raw("bookmarks.yaml")).not.toContain("comment:");
    expect(raw("bookmarks.yaml")).toContain("spdpageCommentOverride: true");
  });

  it("creates a bookmark only after baseline consent; two concurrent scans do not duplicate it", async () => {
    const { saveDiscovery, scanDiscovery } = await import("./discovery");
    writeFileSync(configPath("bookmarks.yaml"), "[]\n");
    saveDiscovery({ enabled: true });
    const first = await scanDiscovery(Date.now(), { force: true });
    expect(first.pending).toHaveLength(1);
    expect(raw("bookmarks.yaml")).toBe("[]\n");
    await Promise.all([
      scanDiscovery(Date.now(), { force: true, addAll: true }),
      scanDiscovery(Date.now(), { force: true, addAll: true }),
    ]);
    expect(raw("bookmarks.yaml").match(/href: https:\/\/photos.example.test/g)).toHaveLength(1);
    expect(raw("bookmarks.yaml")).toContain("spdpageDiscoveryId:");
    writeFileSync(source, "{ broken");
    const failure = await scanDiscovery(Date.now(), { force: true });
    expect(failure.last.status).toBe("sourceFormat");
    expect(raw("bookmarks.yaml")).toContain("photos.example.test");
  });
  it("archives only managed items after repeated healthy absence and restores their YAML", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    const { revision } = await import("./config-files");
    writeFileSync(
      configPath("bookmarks.yaml"),
      "- Manual:\n    - Kept:\n        - href: https://manual.example.test\n",
    );
    saveDiscovery({ enabled: true, cleanup: true, cleanupHours: 1 });
    const now = Date.now();
    const first = await scanDiscovery(now, { force: true });
    expect(first.pending).toHaveLength(1);
    await scanDiscovery(now + 1, { force: true, addAll: true });
    // Another valid route remains; a completely empty config is intentionally not accepted as a deletion.
    writeFileSync(source, JSON.stringify(caddy("remaining.example.test")));
    saveDiscovery({ enabled: true, bookmarks: false, cleanup: true, cleanupHours: 1 });
    await scanDiscovery(now + 2, { force: true });
    const archived = await scanDiscovery(now + 3600003, { force: true });
    expect(archived.archive).toHaveLength(1);
    expect(raw("bookmarks.yaml")).not.toContain("photos.example.test");
    expect(raw("bookmarks.yaml")).toContain("manual.example.test");
    await discoveryAction({ action: "restore", id: archived.archive[0].id, revision: revision() });
    expect(raw("bookmarks.yaml")).toContain("photos.example.test");
  });
  it("starts cleanup over when exports stopped between scans and reports expired data", async () => {
    const { saveDiscovery, scanDiscovery } = await import("./discovery");
    writeFileSync(configPath("bookmarks.yaml"), "[]\n");
    saveDiscovery({ enabled: true, cleanup: true, cleanupHours: 1 });
    const now = Date.now();
    const publish = (name, since, at = now) =>
      writeFileSync(
        source,
        JSON.stringify({
          ...collectRoutes(caddy(name)),
          spdpageExport: { version: 1, at, since },
        }),
      );
    publish("photos.example.test", now - 1000);
    await scanDiscovery(now, { force: true, addAll: true });
    expect(raw("bookmarks.yaml")).toContain("photos.example.test");
    publish("other.example.test", now - 1000);
    await scanDiscovery(now + 1, { force: true });
    publish("other.example.test", now);
    const restart = await scanDiscovery(now + 3600002, { force: true });
    expect(restart.archive).toEqual([]);
    publish("other.example.test", now - MAX_AGE - 50, now - MAX_AGE - 50);
    const expired = await scanDiscovery(now + 3600003, { force: true });
    expect(expired.last.status).toBe("staleSource");
    expect(raw("bookmarks.yaml")).toContain("photos.example.test");
  });
  it("archives a widget attached to a manual tile without removing the tile, and restores it", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    const { revision } = await import("./config-files");
    writeFileSync(configPath("bookmarks.yaml"), "[]\n");
    writeFileSync(
      configPath("services.yaml"),
      "- Manual:\n    - Existing tile:\n        href: https://netdata.example.test\n        description: Preserve me\n",
    );
    writeFileSync(source, JSON.stringify(caddy("netdata.example.test")));
    saveDiscovery({ enabled: true, widgets: "auto", widgetGroup: "Monitoring", cleanup: true, cleanupHours: 1 });
    const now = Date.now();
    await scanDiscovery(now, { force: true });
    await scanDiscovery(now + 1, { force: true, addAll: true });
    expect(raw("services.yaml")).toContain("type: netdata");
    expect(raw("services.yaml")).toContain("spdpageDiscoveryWidgetId:");
    writeFileSync(source, JSON.stringify(caddy("remaining.example.test")));
    saveDiscovery({ enabled: true, bookmarks: false, cleanup: true, cleanupHours: 1 });
    await scanDiscovery(now + 2, { force: true });
    const archived = await scanDiscovery(now + 3600003, { force: true });
    expect(archived.archive).toHaveLength(1);
    expect(raw("services.yaml")).toContain("Preserve me");
    expect(raw("services.yaml")).not.toContain("type: netdata");
    await discoveryAction({ action: "restore", id: archived.archive[0].id, revision: revision() });
    expect(raw("services.yaml")).toContain("type: netdata");
    expect(raw("services.yaml")).toContain("Preserve me");
  });

  it("notifies once per Caddy failure and keeps proposals when outbound bookmark alerts are off", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    const { saveAlerts } = await import("./alerts");
    const sent = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        sent.push(JSON.parse(init.body).content);
        return new Response("{}", { status: 200 });
      }),
    );
    try {
      saveAlerts({
        events: { bookmark: false, widgetAvailable: false, widgetAdded: true, scanError: true },
        discord: { on: true, url: "https://discord.com/api/webhooks/123/fake" },
      });
      saveDiscovery({ enabled: true });
      const now = Date.now();
      writeFileSync(source, "{ malformed secret");
      await scanDiscovery(now, { force: true });
      delete globalThis.__spdpage;
      await scanDiscovery(now + 1, { force: true });
      expect(sent).toHaveLength(1);
      expect(sent[0]).toContain("Caddy");
      expect(sent[0]).not.toContain("secret");
      writeFileSync(source, JSON.stringify(caddy("netdata.example.test")));
      const result = await scanDiscovery(now + 2, { force: true, addAll: true });
      expect(sent).toHaveLength(1);
      const notice = result.notices[0];
      await discoveryAction({
        action: "addWidget",
        id: notice.id,
        expectedUrl: notice.proposal.url,
        group: "Test",
        revision: result.revision,
      });
      expect(sent[1]).toContain("Widget added");
      expect(sent[1]).not.toContain("127.0.0.1");
      delete globalThis.__spdpage;
      await scanDiscovery(now + 3, { force: true });
      expect(sent).toHaveLength(2);
      rmSync(source);
      await scanDiscovery(now + 4, { force: true });
      expect(sent).toHaveLength(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("sends one notification per configured channel after saving, and no duplicates after a restart", async () => {
    const { saveDiscovery, scanDiscovery } = await import("./discovery");
    const { saveAlerts } = await import("./alerts");
    const sent = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url, init) => {
        expect(raw("bookmarks.yaml")).toContain("netdata.example.test");
        sent.push(JSON.parse(init.body));
        return new Response("{}", { status: 200 });
      }),
    );
    try {
      writeFileSync(configPath("settings.yaml"), "title: Test\nlanguage: pl\n");
      writeFileSync(configPath("bookmarks.yaml"), "[]\n");
      writeFileSync(source, JSON.stringify(caddy("netdata.example.test")));
      saveAlerts({
        ntfy: { on: true, url: "https://notify.example.test", topic: "test", token: "" },
        discord: { on: true, url: "https://discord.com/api/webhooks/123/fake" },
        telegram: { on: true, token: "123:abcdefghijklmnopqrstuv", chat: "123" },
      });
      saveDiscovery({ enabled: true });
      const now = Date.now();
      await scanDiscovery(now, { force: true });
      expect(sent).toHaveLength(0);
      await scanDiscovery(now + 1, { force: true, addAll: true });
      expect(sent).toHaveLength(3);
      expect(JSON.stringify(sent)).toContain("Wykryto");
      expect(JSON.stringify(sent)).not.toContain("127.0.0.1");
      delete globalThis.__spdpage;
      await scanDiscovery(now + 2, { force: true });
      expect(sent).toHaveLength(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("discovery safeguards", () => {
  it("does not propose DNS conversion or duplicate a direct IP bookmark", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    writeFileSync(
      configPath("bookmarks.yaml"),
      `- Manual:\n    - Photos:\n        - href: http://127.0.0.1:${port}\n          comment: Backup\n`,
    );
    saveDiscovery({ enabled: true });
    const first = await scanDiscovery(Date.now(), { force: true, addAll: true });
    expect(first.pending).toEqual([]);
    expect(first).not.toHaveProperty("conversions");
    expect(first.notices).toEqual([]);
    expect(raw("bookmarks.yaml")).not.toContain("https://photos");
    const before = raw("bookmarks.yaml");
    const routeBefore = raw("caddy.json");
    const record = Object.keys(JSON.parse(raw("spdpage/discovery-state.json")).records)[0];
    await expect(
      discoveryAction({
        action: "convert",
        id: record,
        kind: "bookmarks",
        group: "Manual",
        name: "Photos",
        revision: first.revision,
      }),
    ).rejects.toThrow();
    expect(raw("bookmarks.yaml")).toBe(before);
    expect(raw("bookmarks.yaml")).toContain("comment: Backup");
    expect(raw("caddy.json")).toBe(routeBefore);
    expect(await scanDiscovery(Date.now(), { force: true })).not.toHaveProperty("conversions");
  });

  it("reports incomplete scans and a monitored host outage without leaking the endpoint in history", async () => {
    const { saveDiscovery, scanDiscovery } = await import("./discovery");
    writeFileSync(source, JSON.stringify(caddy("photos.example.test", "*.example.test")));
    saveDiscovery({ enabled: true, cleanup: true });
    const result = await scanDiscovery(Date.now(), { force: true, hosts: [{ id: 0, online: false }] });
    expect(result.history[0]).toMatchObject({ status: "ok", hostOffline: true, partial: true });
    expect(JSON.stringify(result.history)).not.toContain("127.0.0.1");
    expect(raw("bookmarks.yaml")).toContain("photos.example.test");
  });

  it("rejects a stale widget destination and accepts a current proposal into a new section", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    writeFileSync(configPath("bookmarks.yaml"), "[]\n");
    writeFileSync(source, JSON.stringify(caddy("netdata.example.test")));
    saveDiscovery({ enabled: true });
    const now = Date.now();
    const added = await scanDiscovery(now, { force: true, addAll: true });
    const notice = added.notices[0];
    const request = { action: "addWidget", id: notice.id, group: "New section", expectedUrl: notice.proposal.url };
    const updated = caddy("netdata.example.test");
    updated.apps.http.servers.main.routes[0].handle[0].upstreams[0].dial = "127.0.0.1:1";
    writeFileSync(source, JSON.stringify(updated));
    const current = await scanDiscovery(now + 1, { force: true });
    expect(current.notices[0].proposal.url).toBe("http://127.0.0.1:1");
    await expect(discoveryAction({ ...request, revision: current.revision })).rejects.toThrow();
    expect(raw("services.yaml")).toBe("[]\n");
    const result = await discoveryAction({
      ...request,
      revision: current.revision,
      expectedUrl: current.notices[0].proposal.url,
    });
    expect(result.notices[0].proposal).toBeNull();
    expect(raw("services.yaml")).toContain("New section");
    expect(raw("services.yaml")).toContain("http://127.0.0.1:1");
  });

  it("keeps a rejected widget dismissed across restarts", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    writeFileSync(configPath("bookmarks.yaml"), "[]\n");
    writeFileSync(source, JSON.stringify(caddy("netdata.example.test")));
    saveDiscovery({ enabled: true });
    const added = await scanDiscovery(Date.now(), { force: true, addAll: true });
    await discoveryAction({ action: "rejectWidget", id: added.notices[0].id, revision: added.revision });
    delete globalThis.__spdpage;
    const result = await scanDiscovery(Date.now(), { force: true });
    expect(result.notices[0].proposal).toBeNull();
    expect(raw("services.yaml")).toBe("[]\n");
  });
});
