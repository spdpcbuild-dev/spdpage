import { mkdtempSync, rmSync } from "fs";
import { createServer } from "http";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let icons;
let server;

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 1)]);

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn() }) }));
  icons = await import("./icons");
});

afterEach(() => {
  server?.close();
  server = null;
  rmSync(folder, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

const serve = async (pages) => {
  server = createServer((req, res) => {
    res.statusCode = pages[req.url] ? 200 : 404;
    res.end(pages[req.url] ?? "");
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  return `http://127.0.0.1:${server.address().port}/`;
};

describe("icon pack", () => {
  it("holds each icon in colour and as a shape", () => {
    expect(icons.pictureType(icons.packIcon("plex", false))).toBe("webp");
    expect(icons.pictureType(icons.packIcon("plex", true))).toBe("webp");
    expect(icons.packIcon("constructor", false)).toBeNull();
  });
});

describe("findIcons", () => {
  it.each([
    ["Home Assistant", "home-assistant.png"],
    ["AdGuard Home", "adguard-home.png"],
    ["Jellyfin (salon)", "jellyfin.png"],
  ])("knows %s by name", async (name, icon) => {
    expect((await icons.findIcons({ name, href: "" }))[0]).toBe(icon);
  });

  it("knows an application by the title of its page", async () => {
    const href = await serve({ "/": "<title>Jellyfin</title>" });
    expect((await icons.findIcons({ name: "Films", href }))[0]).toBe("jellyfin.png");
  });

  it("takes the picture of an unknown page", async () => {
    const href = await serve({
      "/": '<link rel="icon" href="/small.png" sizes="16x16"><link sizes="192x192" rel=\'icon\' href=big.png>',
      "/big.png": png,
    });
    const [icon] = await icons.findIcons({ name: "Zzyzx", href });
    expect(icon).toMatch(/^\/api\/spdpage\/icon\/[a-f0-9]{16}\.png$/);
    expect(icons.listSiteIcons()).toHaveLength(1);
  });

  it("keeps nothing that is not a picture", async () => {
    const href = await serve({ "/": '<link rel="icon" href="/x.png">', "/x.png": "<html>not found, sorry</html>" });
    expect(await icons.findIcons({ name: "Zzyzx", href })).toEqual([]);
    expect(icons.listSiteIcons()).toHaveLength(0);
  });

  it("copes with a bad or silent address", async () => {
    expect(await icons.findIcons({ name: "", href: "file:///etc/passwd" })).toEqual([]);
    expect(await icons.findIcons({ name: "Zzyzx", href: "http://127.0.0.1:1/" })).toEqual([]);
  });
});
