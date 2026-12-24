import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let access;
let store;

function response() {
  const headers = {};
  const res = { headers, statusCode: 200, body: undefined };
  res.setHeader = (name, value) => {
    headers[name] = value;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  return res;
}

const withCookie = (res) => ({
  headers: { "x-spdpage": "1", cookie: `other=1; ${res.headers["Set-Cookie"].split(";")[0]}` },
});

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.stubEnv("HOMEPAGE_AUTH_ENABLED", "");
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn() }) }));
  store = await import("./store");
  access = await import("./edit-access");
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

describe("appearance storage", () => {
  it("starts with the built-in themes and no files written", () => {
    const state = store.readAppearance({ background: { image: "https://example.com/a.jpg" } });
    expect(state.themes.map((theme) => theme.id)).toEqual(["nebula", "orbit", "aurora", "glass", "sahara"]);
    expect(state.appearance.theme).toBe("nebula");
    expect(state.configWallpaper).toBe("https://example.com/a.jpg");
  });

  it("lets settings.yaml preset the look and a saved choice win over it", () => {
    const settings = { spdpage: { theme: "glass", blur: 5 } };
    expect(store.readAppearance(settings).appearance).toMatchObject({ theme: "glass", blur: 5 });
    store.saveAppearance({ theme: "orbit" }, settings);
    expect(store.readAppearance(settings).appearance).toMatchObject({ theme: "orbit", blur: 5 });
  });

  it("survives a damaged file, a missing theme and a missing wallpaper", () => {
    mkdirSync(join(folder, "spdpage"));
    writeFileSync(join(folder, "spdpage", "appearance.json"), "{broken");
    expect(store.readAppearance({}).appearance.theme).toBe("nebula");
    writeFileSync(
      join(folder, "spdpage", "appearance.json"),
      JSON.stringify({ theme: "gone", wallpaper: "upload:0123456789abcdef.png" }),
    );
    expect(store.readAppearance({}).appearance).toMatchObject({ theme: "nebula", wallpaper: "theme" });
  });

  it("finds themes added to the config folder", () => {
    mkdirSync(join(folder, "themes", "mine", "icons"), { recursive: true });
    writeFileSync(join(folder, "themes", "mine", "theme.css"), ":root{}");
    writeFileSync(join(folder, "themes", "mine", "theme.json"), '{"name":"Mine","mode":"light","wallpaper":"../x"}');
    writeFileSync(join(folder, "themes", "mine", "icons", "plex.svg"), "<svg/>");
    expect(store.listThemes().at(-1)).toMatchObject({
      id: "mine",
      name: "Mine",
      mode: "light",
      wallpaper: null,
      icons: ["plex"],
      custom: true,
    });
  });
});

describe("saved styles", () => {
  it("keep their wallpaper on the disk until they are removed", () => {
    const walls = join(folder, "spdpage", "wallpapers");
    mkdirSync(walls, { recursive: true });
    const [mine, next] = ["a".repeat(16), "b".repeat(16)].map((name) => `${name}.webp`);
    [mine, next].forEach((name) => writeFileSync(join(walls, name), "x"));
    const look = { theme: "aurora", wallpaper: `upload:${mine}`, blur: 5, dim: 10, icons: "flat" };
    const style = { name: " Evening ", ...look, extra: 1 };
    const saved = store.saveAppearance({ wallpaper: `upload:${next}`, styles: [style, style, { name: "" }] }, {});
    expect(saved.styles).toEqual([{ name: "Evening", ...look }]);
    expect(store.listUploads().sort()).toEqual([mine, next]);
    store.saveAppearance({ styles: [] }, {});
    expect(store.listUploads()).toEqual([next]);
  });
});

describe("edit password", () => {
  it("is set once, stored only as a hash and opens editing", async () => {
    expect(access.accessState({ headers: {} })).toBe("setup");
    expect(await access.setup({ headers: {} }, response(), "short")).toBe("short");
    const res = response();
    expect(await access.setup({ headers: {} }, res, "long enough")).toBe("ok");
    const file = join(folder, "spdpage", "edit-access.json");
    expect(readFileSync(file, "utf8")).not.toContain("long enough");
    expect(statSync(file).mode & 0o077).toBe(0);
    expect(res.headers["Set-Cookie"]).toMatch(/HttpOnly; SameSite=Strict/);
    expect(access.canEdit(withCookie(res))).toBe(true);
    expect(access.accessState({ headers: {} })).toBe("locked");
    expect(await access.setup({ headers: {} }, response(), "another password")).toBe("exists");
  });

  it("refuses wrong passwords and slows down guessing", async () => {
    await access.setup({ headers: {} }, response(), "long enough");
    for (let i = 0; i < 5; i += 1) expect(await access.unlock({ headers: {} }, response(), "wrong")).toBe("wrong");
    expect(await access.unlock({ headers: {} }, response(), "long enough")).toBe("wait");
    access.resetFailures();
    expect(await access.unlock({ headers: {} }, response(), "long enough")).toBe("ok");
  });

  it("changes only with the present password, and signs the others out", async () => {
    const first = response();
    await access.setup({ headers: {} }, first, "long enough");
    expect(await access.changePassword({ headers: {} }, response(), "wrong", "another password")).toBe("wrong");
    expect(await access.changePassword({ headers: {} }, response(), "long enough", "short")).toBe("short");
    const second = response();
    expect(await access.changePassword({ headers: {} }, second, "long enough", "another password")).toBe("ok");
    expect(access.canEdit(withCookie(first))).toBe(false);
    expect(access.canEdit(withCookie(second))).toBe(true);
    expect(await access.unlock({ headers: {} }, response(), "long enough")).toBe("wrong");
    expect(await access.unlock({ headers: {} }, response(), "another password")).toBe("ok");
  });

  it("does not accept a changed or expired cookie", async () => {
    const res = response();
    await access.setup({ headers: {} }, res, "long enough");
    const value = res.headers["Set-Cookie"].split(";")[0];
    const [expires, signature] = value.split("=")[1].split(".");
    const check = (cookie) => access.canEdit({ headers: { cookie: `spdpage_edit=${cookie}` } });
    expect(check(`${Number(expires) + 1}.${signature}`)).toBe(false);
    expect(check(`1.${signature}`)).toBe(false);
    expect(check("nonsense")).toBe(false);
  });

  it("does not return to first use when the file is damaged", () => {
    mkdirSync(join(folder, "spdpage"));
    writeFileSync(join(folder, "spdpage", "edit-access.json"), "{broken");
    expect(access.accessState({ headers: {} })).toBe("locked");
  });

  it("guards handlers with the header and the session", async () => {
    const handler = vi.fn((req, res) => res.json({ done: true }));
    const guarded = access.requireEdit(handler);
    const noHeader = response();
    await guarded({ headers: {} }, noHeader);
    expect(noHeader.statusCode).toBe(403);
    const noSession = response();
    await guarded({ headers: { "x-spdpage": "1" } }, noSession);
    expect(noSession.statusCode).toBe(401);
    const session = response();
    await access.setup({ headers: {} }, session, "long enough");
    await guarded(withCookie(session), response());
    expect(handler).toHaveBeenCalledOnce();
  });
});
