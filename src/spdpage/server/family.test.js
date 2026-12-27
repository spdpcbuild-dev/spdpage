import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { familyKey, familyView, forMain, forPage, freeSlug, normalizePage, slugOf } from "spdpage/family";

let folder;
let edit;
let files;
let family;

const services = `- Media: # note
    - Plex:
        href: http://plex.local # keep
    - Inner:
        - Photos:
            href: https://photos.local/
- Tools:
    - Router:
        href: http://10.0.0.1
    - Bare:
`;
const bookmarks = `- Web:
    - News:
        - abbr: NE
          href: https://news.example
`;
const put = (name, text) => writeFileSync(join(folder, name), text);
const get = (name) => readFileSync(join(folder, name), "utf8");
const change = (values) => edit.apply({ revision: files.revision(), ...values });

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "spdpage-family-"));
  mkdirSync(join(folder, "spdpage"));
  vi.stubEnv("HOMEPAGE_CONFIG_DIR", folder);
  vi.resetModules();
  vi.doMock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn(), debug: vi.fn() }) }));
  put("services.yaml", services);
  put("bookmarks.yaml", bookmarks);
  put("settings.yaml", "title: Main\n");
  put("widgets.yaml", "[]\n");
  edit = await import("./config-edit");
  files = await import("./config-files");
  family = await import("./family");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock("next-auth/jwt");
  vi.doUnmock("utils/config/api-response");
  rmSync(folder, { recursive: true, force: true });
});

describe("pages of the family", () => {
  it("makes and checks addresses", () => {
    expect(slugOf(" Dom Łódź! ")).toBe("dom-lodz");
    expect(freeSlug("dom", ["pl"])).toBe(true);
    for (const bad of ["pl", "api", "a/b", "-a", "", "Dom"]) expect(freeSlug(bad, ["pl"])).toBe(false);
    expect(normalizePage({ slug: "dom", theme: "x y", clock: false, junk: 1 })).toMatchObject({
      slug: "dom",
      name: "dom",
      theme: "nebula",
      clock: false,
      search: true,
    });
    expect(normalizePage({ slug: "../x" })).toBeNull();
  });

  it("saves, renames and deletes", () => {
    family.savePage({ slug: "dom", name: "Dom", theme: "orbit" });
    expect(() => family.savePage({ slug: "dom", name: "Other" })).toThrow("slugTaken");
    expect(() => family.savePage({ slug: "en", name: "Other" })).toThrow("slug");
    expect(() => family.savePage({ slug: "x", name: "Other" }, "gone")).toThrow("changed");
    expect(family.savePage({ slug: "home", name: "Dom", theme: "gone" }, "dom")).toMatchObject([{ slug: "home" }]);
    expect(family.readPages()[0].theme).not.toBe("gone");
    expect(family.deletePage("home")).toEqual([]);
  });

  it("persists only the chosen page's theme and keeps all other settings intact", () => {
    family.savePage({
      slug: "dom",
      name: "Dom",
      theme: "nebula",
      wallpaper: "builtin:aurora",
      clock: false,
      order: [familyKey("services", "Media", "Plex")],
      tiles: { [familyKey("services", "Media", "Plex")]: { label: "Films", details: false } },
    });
    family.savePage({ slug: "kids", theme: "glass", wallpaper: "none" });
    const [home, kids] = family.readPages();
    const raw = JSON.parse(get("spdpage/pages.json"));
    raw.pages[1].futureSetting = "retained";
    raw.futureMetadata = true;
    put("spdpage/pages.json", JSON.stringify(raw));
    put("spdpage/appearance.json", JSON.stringify({ theme: "sahara" }));
    expect(family.setPageTheme("dom", "orbit")).toBe("orbit");
    expect(family.readPages()).toEqual([{ ...home, theme: "orbit" }, kids]);
    expect(JSON.parse(get("spdpage/pages.json"))).toEqual({
      ...raw,
      pages: [{ ...raw.pages[0], theme: "orbit" }, raw.pages[1]],
    });
    expect(familyView(family.readPages()[0], [], []).page.theme).toBe("orbit");
    expect(get("spdpage/appearance.json")).toBe('{"theme":"sahara"}');
    expect(get("settings.yaml")).toBe("title: Main\n");
    expect(get("services.yaml")).toBe(services);
    expect(get("bookmarks.yaml")).toBe(bookmarks);

    const saved = get("spdpage/pages.json");
    for (const invalid of ["../orbit", "unknown", null, ["orbit"]]) {
      expect(() => family.setPageTheme("dom", invalid)).toThrow("shape");
    }
    expect(() => family.setPageTheme("gone", "orbit")).toThrow("missing");
    expect(get("spdpage/pages.json")).toBe(saved);
  });

  it("allows only the narrow theme write without editor access, with host, login and header checks", async () => {
    vi.stubEnv("HOMEPAGE_AUTH_ENABLED", "false");
    vi.stubEnv("HOMEPAGE_ALLOWED_HOSTS", "family.local");
    vi.doMock("next-auth/jwt", () => ({ getToken: vi.fn().mockResolvedValue(null) }));
    vi.doMock("utils/config/api-response", () => ({
      servicesResponse: async () => [],
      bookmarksResponse: async () => [],
    }));
    family.savePage({ slug: "dom", name: "Dom", theme: "nebula" });
    const { default: handler } = await import("pages/api/spdpage/pages");
    async function send(body, headers = { host: "family.local", "x-spdpage": "1" }, method = "POST") {
      const res = {
        statusCode: 200,
        setHeader: vi.fn(),
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(data) {
          this.data = data;
          return this;
        },
      };
      await handler({ method, body, headers, query: { page: "dom" } }, res);
      return res;
    }
    const changeTheme = { action: "theme", slug: "dom", theme: "orbit" };
    expect((await send(changeTheme, { host: "family.local" })).statusCode).toBe(403);
    expect((await send(changeTheme, { host: "other.local", "x-spdpage": "1" })).statusCode).toBe(400);
    expect((await send({ ...changeTheme, name: "Intruder" })).statusCode).toBe(422);
    expect((await send({ ...changeTheme, slug: "absent" })).statusCode).toBe(404);
    expect((await send({ ...changeTheme, theme: "unknown" })).statusCode).toBe(422);
    expect((await send({ action: "delete", slug: "dom" })).statusCode).toBe(401);
    expect((await send({ action: "save", page: { slug: "dom", name: "New" }, before: "dom" })).statusCode).toBe(401);
    expect((await send(changeTheme)).data).toEqual({ theme: "orbit" });
    expect((await send(undefined, undefined, "GET")).data.page).toMatchObject({ name: "Dom", theme: "orbit" });

    vi.stubEnv("HOMEPAGE_AUTH_ENABLED", "true");
    expect((await send({ ...changeTheme, theme: "glass" })).statusCode).toBe(401);
    expect(family.readPages()[0].theme).toBe("orbit");
  });

  it("switches tiles and keeps comments", () => {
    const result = change({
      action: "marks",
      slug: "dom",
      marks: [
        { kind: "services", path: [0, 0], here: true, main: true },
        { kind: "services", path: [0, 1, 0], here: true, main: false },
        { kind: "services", path: [1, 1], here: true, main: true },
        { kind: "bookmarks", path: [0, 0], here: true, main: true },
      ],
    });
    expect(get("services.yaml")).toContain("# keep");
    expect(get("services.yaml")).toContain("# note");
    expect(result.services[0].items[1].items[0].main).toMatchObject({ showOn: "dom", onMain: "false" });
    expect(result.bookmarks[0].items[0].main.showOn).toBe("dom");
    // Another address, and off again.
    const next = change({
      action: "marks",
      slug: "home",
      before: "dom",
      marks: [{ kind: "services", path: [0, 0], here: false, main: true }],
    });
    expect(next.services[0].items[0].main).toEqual({ href: "http://plex.local" });
    expect(next.services[0].items[1].items[0].main.showOn).toBe("home");
    // Nothing is lost with the page.
    change({ action: "dropPage", slug: "home" });
    expect(get("services.yaml")).not.toMatch(/showOn|onMain/);
    expect(get("bookmarks.yaml")).not.toContain("showOn");
  });

  it("keeps the marks when a tile is edited", () => {
    change({ action: "marks", slug: "dom", marks: [{ kind: "services", path: [0, 0], here: true, main: false }] });
    const [{ items }] = edit.overview().services;
    change({ action: "save", kind: "services", path: [0, 0], parent: [0], name: "Plex 2", entry: items[0] });
    expect(edit.overview().services[0].items[0]).toMatchObject({
      name: "Plex 2",
      main: { showOn: "dom", onMain: "false" },
    });
    expect(get("services.yaml")).toContain("onMain: false");
  });

  it("imports another Homepage and can take it back", () => {
    const old = {
      services: `- Films:
    - Our Plex:
        href: https://www.plex.local/
    - Sub:
        - Music:
            href: http://music.local
            widget:
              type: navidrome
              key: "{{HOMEPAGE_VAR_X}}"
- Tools:
    - router:
        icon: router.png
`,
      bookmarks: `- Web:
    - News again:
        - href: http://news.example
    - Bank:
        - href: https://bank.example
`,
      settings:
        "title: Our home\nbackground:\n  image: https://img.example/a.jpg\nlayout:\n  Films:\n    icon: film.png\n",
    };
    const result = change({ action: "importPage", slug: "dom", files: old });
    expect(result.services[0].items[0].main).toEqual({ href: "http://plex.local", showOn: "dom" });
    expect(result.services[1].items[0].main.showOn).toBe("dom");
    expect(result.services[2]).toMatchObject({
      name: "Films",
      items: [{ name: "Music", main: { href: "http://music.local", showOn: "dom", onMain: "false" } }],
    });
    expect(get("services.yaml")).toContain("{{HOMEPAGE_VAR_X}}");
    expect(result.bookmarks[0].items.map(({ name, main }) => [name, main.onMain])).toEqual([
      ["News", undefined],
      ["Bank", "false"],
    ]);
    expect(result.layout.Films.icon).toBe("film.png");
    expect(edit.lookOfFile(old.settings)).toEqual({ name: "Our home", background: "https://img.example/a.jpg" });
    files.undo();
    expect(get("services.yaml")).toBe(services);
    expect(() => change({ action: "importPage", slug: "dom", files: { services: "a: [" } })).toThrow();
  });

  it("persists independent order and tile settings without editing the dashboard or exposing hidden tiles", () => {
    const showOn = "home,kids";
    const original = [
      {
        name: "Media",
        services: [{ name: "Player", showOn }, { name: "Private" }],
        groups: [{ name: "Other", services: [{ name: "Radio", showOn, widgets: [{ type: "radio" }] }] }],
      },
    ];
    const links = [
      {
        name: "Media",
        bookmarks: [
          { name: "A", showOn },
          { name: "B", showOn },
        ],
      },
    ];
    const radio = familyKey("services", "Media", "Other", "Radio");
    const privateKey = familyKey("services", "Media", "Private");
    const b = familyKey("bookmarks", "Media", "B");
    const before = JSON.stringify([original, links]);
    family.savePage({
      slug: "home",
      order: [familyKey("bookmarks", "Media"), radio, b, privateKey],
      tiles: {
        [radio]: { label: "Music", icon: "radio.png", details: false, description: "Jazz", token: "private" },
        [b]: { label: "Link" },
        [privateKey]: { label: "Hidden" },
      },
    });
    family.savePage({ slug: "kids" });
    const [home, kids] = family.readPages();
    const first = familyView(home, original, links);
    expect(first.services[0].services[0]).toMatchObject({
      name: "Radio",
      familyGroup: "Other",
      familyLabel: "Music",
      familyDetails: false,
      description: "Jazz",
      icon: "radio.png",
      widgets: [{ type: "radio" }],
    });
    expect(first.bookmarks[0].bookmarks[0]).toMatchObject({ name: "B", familyLabel: "Link" });
    expect(first.bookmarks[0].familyPosition).toBeLessThan(first.services[0].familyPosition);
    expect(JSON.stringify(first)).not.toMatch(/Hidden|Private|private/);
    const second = familyView(kids, original, links);
    expect(second.services[0].services[0].name).toBe("Player");
    expect(second.bookmarks[0].bookmarks[0].name).toBe("A");
    expect(JSON.stringify(second)).not.toContain("Music");
    expect(JSON.stringify([original, links])).toBe(before);
    expect(get("services.yaml")).toBe(services);
    expect(get("bookmarks.yaml")).toBe(bookmarks);
    expect(get("spdpage/pages.json")).not.toContain("token");
  });

  it("shows each page its own tiles", () => {
    const groups = [
      {
        name: "A",
        services: [{ name: "1", showOn: "dom, kids" }, { name: "2", showOn: ["dom"], onMain: false }, { name: "3" }],
        groups: [{ name: "In", services: [{ name: "4", onMain: "false", showOn: "kids" }], groups: [] }],
      },
      { name: "Empty", services: [], groups: [] },
      { name: "B", bookmarks: [{ name: "5", showOn: "dom", onMain: false }] },
    ];
    const names = (list) =>
      list.flatMap((group) => [
        ...(group.services ?? group.bookmarks).map(({ name }) => name),
        ...names(group.groups ?? []),
      ]);
    expect(names(forMain(groups))).toEqual(["1", "3"]);
    expect(forMain(groups).map(({ name }) => name)).toEqual(["A", "Empty"]);
    expect(names(forPage(groups, "dom"))).toEqual(["1", "2", "5"]);
    expect(names(forPage(groups, "kids"))).toEqual(["1", "4"]);
    expect(forPage(groups, "none")).toEqual([]);
  });
});
