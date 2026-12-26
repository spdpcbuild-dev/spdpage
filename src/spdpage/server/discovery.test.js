import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { createServer } from "net";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
  it("fills only a private comment, keeps YAML comments, and permits one-click undo", async () => {
    const { saveDiscovery, scanDiscovery, discoveryAction } = await import("./discovery");
    const { revision } = await import("./config-files");
    saveDiscovery({ enabled: true });
    const first = await scanDiscovery(Date.now(), { force: true });
    expect(first.last.status).toBe("ok");
    expect(raw("bookmarks.yaml")).toContain(`comment: 127.0.0.1:${port}`);
    expect(raw("bookmarks.yaml")).toContain("# Keep this comment");
    expect(first.pending).toEqual([]);
    discoveryAction({ action: "undoComments", revision: revision() });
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
    expect(failure.last.status).toBe("invalidSource");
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
    discoveryAction({ action: "restore", id: archived.archive[0].id, revision: revision() });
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
    discoveryAction({ action: "restore", id: archived.archive[0].id, revision: revision() });
    expect(raw("services.yaml")).toContain("type: netdata");
    expect(raw("services.yaml")).toContain("Preserve me");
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
