import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let folder;
let start;
let edit;
let files;
let themes;
let store;
const put = (name, text) => writeFileSync(join(folder, name), text);
const get = (name) => readFileSync(join(folder, name), "utf8");
const reason = (work) => {
  try {
    work();
    return null;
  } catch (error) {
    return error.code;
  }
};

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-"));
  vi.resetModules();
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn(), debug: vi.fn() }) }));
  vi.doMock("utils/config/dashboard", () => ({ invalidateDashboardData: vi.fn() }));
  for (const name of ["services.yaml", "bookmarks.yaml"]) copyFileSync(`src/skeleton/${name}`, join(folder, name));
  start = await import("./start");
  edit = await import("./config-edit");
  files = await import("./config-files");
  themes = await import("./own-themes");
  store = await import("./store");
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

const names = (kind) => edit.overview()[kind].map(({ name, items }) => [name, items.map((item) => item.name)]);

describe("first start", () => {
  it("is only on an untouched page", () => {
    expect(start.isFirstRun()).toBe(true);
    put("services.yaml", "- Mine:\n    - Plex:\n        href: http://a\n");
    expect(start.isFirstRun()).toBe(false);
    rmSync(join(folder, "services.yaml"));
    expect(start.isFirstRun()).toBe(true);
    mkdirSync(join(folder, "spdpage"));
    put("spdpage/edit-access.json", "{}");
    expect(start.isFirstRun()).toBe(false);
  });

  it("puts the first shortcuts in place of the samples and later beside the others", () => {
    const add = (section, name) =>
      edit.firstLinks({
        section,
        links: [{ name, href: "http://10.0.0.2", icon: "plex.png" }],
        fresh: start.isSample("services.yaml"),
      });
    add("Mine", "Plex");
    expect(names("services")).toEqual([["Mine", ["Plex"]]]);
    expect(edit.overview().services[0].items[0].main).toEqual({ icon: "plex.png", href: "http://10.0.0.2" });
    add("Mine", "Immich");
    add("Other", "Dozzle");
    expect(names("services")).toEqual([
      ["Mine", ["Plex", "Immich"]],
      ["Other", ["Dozzle"]],
    ]);
  });
});

describe("import from Homepage", () => {
  const services =
    "- Media:\n    - Plex:\n        icon: /icons/plex.png\n        href: http://plex.local\n        widget:\n          type: plex\n          key: {{HOMEPAGE_VAR_PLEX}}\n";

  it("replaces files as they are, tells what is missing and can be undone in one step", () => {
    const before = get("services.yaml");
    const report = start.importFiles({ mode: "replace", files: { "services.yaml": services, "other.yaml": "a" } });
    expect(report).toEqual({
      files: ["services.yaml"],
      variables: ["HOMEPAGE_VAR_PLEX"],
      pictures: ["/icons/plex.png"],
    });
    expect(get("services.yaml")).toBe(services);
    files.undo();
    expect(get("services.yaml")).toBe(before);
  });

  it("keeps the pictures that the files name, and only those", () => {
    const pictures = { "plex.png": "eA==", "other.png": "eQ==", "../a.png": "eA==" };
    const report = start.importFiles({ mode: "replace", files: { "services.yaml": services }, pictures });
    expect(report.pictures).toEqual([]);
    const [, name] = /icon: \/api\/spdpage\/icon\/([a-f0-9]{16}\.png)/.exec(get("services.yaml"));
    expect(get(`spdpage/icons/${name}`)).toBe("x");
    expect(readdirSync(join(folder, "spdpage/icons"))).toEqual([name]);
  });

  it("adds only what is not here yet", () => {
    put("services.yaml", "- Media:\n    - My Plex:\n        href: http://plex.local/\n");
    const more = `${services}    - Immich:\n        href: http://immich.local\n`;
    start.importFiles({ mode: "add", files: { "services.yaml": more } });
    expect(names("services")).toEqual([["Media", ["My Plex", "Immich"]]]);
    expect(get("services.yaml")).not.toMatch(/showOn|onMain/);
    expect(reason(() => start.importFiles({ mode: "add", files: { "settings.yaml": "title: A" } }))).toBe("noFiles");
  });

  it("writes nothing when a file is damaged or nothing fits", () => {
    const before = get("services.yaml");
    const broken = { "services.yaml": services, "settings.yaml": "a: [" };
    expect(reason(() => start.importFiles({ mode: "replace", files: broken }))).toBe("yaml");
    expect(get("services.yaml")).toBe(before);
    expect(reason(() => start.importFiles({ files: { "../x.yaml": "a: 1" } }))).toBe("noFiles");
  });
});

describe("own themes", () => {
  const values = { mode: "light", ink: "#102030", accent: "#a84820", panelAlpha: 40, radius: 99 };

  it("are saved as themes, changed and deleted", () => {
    const id = themes.saveOwnTheme({ name: "Wieczór", values, wallpaper: "builtin:dawn" });
    expect(id).toBe("own-wieczor");
    const theme = () => store.listThemes().find((item) => item.id === id);
    expect(theme()).toMatchObject({ name: "Wieczór", mode: "light", wallpaper: "dawn", colour: "#040e18" });
    expect(theme().own).toMatchObject({ ink: "#102030", radius: 32, tileAlpha: 7 });
    expect(get(`themes/${id}/theme.css`)).toContain("--sp-ink: 16 32 48;");
    expect(themes.saveOwnTheme({ name: "Wieczór", values })).toBe("own-wieczor-2");
    themes.saveOwnTheme({ id, name: "Noc", values: { ...values, mode: "dark" } });
    expect(theme()).toMatchObject({ name: "Noc", mode: "dark", wallpaper: null });
    themes.deleteOwnTheme(id);
    expect(theme()).toBeUndefined();
  });

  it("keep a copy of an uploaded picture, and the one before it", () => {
    const pictures = ["a", "b", "c"].map((letter) => `${letter.repeat(16)}.webp`);
    mkdirSync(join(folder, "spdpage/wallpapers"), { recursive: true });
    pictures.forEach((name) => put(`spdpage/wallpapers/${name}`, "x"));
    const id = themes.saveOwnTheme({ name: "A", values, wallpaper: `upload:${pictures[0]}` });
    pictures.slice(1).forEach((name) => themes.saveOwnTheme({ id, name: "A", values, wallpaper: `upload:${name}` }));
    const kept = pictures.map((name) => existsSync(join(folder, "themes", id, name)));
    expect(kept).toEqual([false, true, true]);
    themes.saveOwnTheme({ id, name: "A", values, wallpaper: `file:${pictures[1]}` });
    expect(store.listThemes().find((theme) => theme.id === id).wallpaper).toBe(pictures[1]);
  });

  it("never touch a theme that was not made here", () => {
    mkdirSync(join(folder, "themes/mine"), { recursive: true });
    put("themes/mine/theme.css", ":root{}");
    for (const id of ["mine", "nebula", "../x", "own-nothing"]) {
      expect(reason(() => themes.deleteOwnTheme(id))).toBe("changed");
      expect(reason(() => themes.saveOwnTheme({ id, name: "A", values }))).toBe("changed");
    }
    expect(existsSync(join(folder, "themes/mine/theme.css"))).toBe(true);
  });
});
