import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { displayOrder } from "spdpage/order";

let folder;
let edit;
let files;
let backup;
let hosts;

const services = `# my services
- Media: # group note
    - Plex:
        icon: plex.png
        href: http://plex.local # keep me
        widget:
          type: plex
          url: http://10.0.0.2:32400
          key: PLEXKEY-1
    - Inner:
        - Gitea:
            href: http://git.local
            widget:
              type: customapi
              url: http://user:URLPASS@git.local/api
              headers:
                Authorization: Bearer HEADERKEY
                Accept: application/json
              mappings:
                - field: a
                  label: A
- Network:
    - AdGuard:
        href: http://dns.local
        widget:
          type: adguard
          url: http://dns.local
          username: admin
          password: {{HOMEPAGE_VAR_DNS}}
`;
const put = (name, text) => writeFileSync(join(folder, name), text);
const get = (name) => readFileSync(join(folder, name), "utf8");
const change = (values) => edit.apply({ revision: files.revision(), ...values });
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
  put("services.yaml", services);
  put("bookmarks.yaml", "- Links:\n    - GitHub:\n        - abbr: GH\n          href: https://github.com/\n");
  put("settings.yaml", "title: Home\nlayout:\n  Network:\n    style: row\n    columns: 4\n  Media:\n    style: row\n");
  put(
    "widgets.yaml",
    "- resources:\n    cpu: true\n    label: NAS\n    disk: /\n- openweathermap:\n    apiKey: WEATHERKEY\n",
  );
  edit = await import("./config-edit");
  files = await import("./config-files");
  backup = await import("./backup");
  hosts = await import("./hosts");
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(folder, { recursive: true, force: true });
});

describe("reading the configuration", () => {
  it("lists groups, nested groups and widgets without any secret", () => {
    const data = edit.overview();
    const sent = JSON.stringify(data);
    for (const secret of ["PLEXKEY", "URLPASS", "HEADERKEY", "WEATHERKEY"]) expect(sent).not.toContain(secret);
    expect(data.services[0]).toMatchObject({ name: "Media", group: true, path: [0] });
    expect(data.services[0].items[1]).toMatchObject({ name: "Inner", group: true, path: [0, 1] });
    expect(data.services[1].items[0].widget.values.password).toBe("{{HOMEPAGE_VAR_DNS}}");
    expect(data.services[0].items[1].items[0].widget.extra).toContain("application/json");
    expect(data.order).toEqual(["Network", "Media"]);
  });

  it("hides secrets in a file that cannot be parsed", () => {
    put("services.yaml", "- A:\n  - B: [\n     key: BROKENKEY\n     password: 'x y'\n");
    expect(files.open("services.yaml").text).not.toMatch(/BROKENKEY|x y/);
    expect(edit.overview().broken["services.yaml"]).toBeTruthy();
  });
});

describe("changing the configuration", () => {
  it("edits one field and keeps comments, secrets and variables", () => {
    const plex = edit.overview().services[0].items[0];
    change({
      action: "save",
      kind: "services",
      path: plex.path,
      parent: [0],
      name: "Plex",
      entry: { ...plex, main: { ...plex.main, description: "Films" } },
    });
    const text = get("services.yaml");
    expect(text).toContain("# my services");
    expect(text).toContain("http://plex.local # keep me");
    expect(text).toContain("description: Films");
    expect(text).toContain("key: PLEXKEY-1");
    expect(text).toContain("password: {{HOMEPAGE_VAR_DNS}}");
    expect(text).toContain("Authorization: Bearer HEADERKEY");
    expect(text).not.toContain("__SPDPAGE");
  });

  it("adds a service with typed widget options and moves it to another group", () => {
    change({
      action: "save",
      kind: "services",
      parent: [1],
      name: "Radarr: 4K",
      entry: {
        main: { href: "http://r.local" },
        widget: { type: "radarr", values: { url: "http://r", key: "12345", enableQueue: "true" }, fields: ["wanted"] },
      },
    });
    let added = edit.overview().services[1].items[1];
    expect(added.name).toBe("Radarr: 4K");
    expect(get("services.yaml")).toMatch(/key: "12345"\n\s+enableQueue: true/);
    change({ action: "save", kind: "services", path: added.path, parent: [0, 1], name: added.name, entry: added });
    added = edit.overview().services[0].items[1].items[1];
    expect(added.name).toBe("Radarr: 4K");
    expect(get("services.yaml")).toContain('key: "12345"');
  });

  it("renames a group in the layout too, reorders and deletes", () => {
    change({ action: "rename", kind: "services", path: [0], name: "Films" });
    expect(get("settings.yaml")).toMatch(/ {2}Films:\n {4}style: row/);
    change({ action: "order", names: ["Films", "Links", "Network"] });
    expect(edit.overview().order).toEqual(["Films", "Links", "Network"]);
    expect(get("settings.yaml")).toContain("columns: 4");
    change({ action: "layout", name: "Films", values: { initiallyCollapsed: true, icon: "plex.png" } });
    expect(edit.overview().layout.Films).toEqual({ initiallyCollapsed: true, icon: "plex.png" });
    change({ action: "delete", kind: "services", path: [0, 0] });
    expect(get("services.yaml")).not.toContain("PLEXKEY");
  });

  it("keeps the size of a section, and forgets it", () => {
    const size = (values) => change({ action: "layout", name: "Media", values });
    size({ height: 640 });
    size({ width: 4 });
    expect(edit.overview().layout.Media).toMatchObject({ height: 640, width: 4 });
    expect(get("settings.yaml")).toContain("height: 640");
    for (const height of ["640", -1, 0, 1.5, 99999]) expect(() => size({ height })).toThrow();
    size({ height: null });
    expect(edit.overview().layout.Media).not.toHaveProperty("height");
    expect(edit.overview().layout.Media.width).toBe(4);
  });

  it("persists hidden dashboard sections independently of collapse, contents and order", () => {
    const original = get("services.yaml");
    const order = displayOrder(edit.overview());
    expect(edit.overview().layout.Media.hideOnHome).toBeUndefined();
    change({ action: "rename", kind: "services", path: [0], name: "Media", values: { hideOnHome: true } });
    expect(edit.overview().layout.Media.hideOnHome).toBe(true);
    expect(edit.overview().layout.Media.initiallyCollapsed).toBeUndefined();
    expect(get("settings.yaml")).toContain("hideOnHome: true");
    expect(get("services.yaml")).toEqual(original);
    expect(displayOrder(edit.overview())).toEqual(order);
    change({ action: "rename", kind: "services", path: [0], name: "Films" });
    expect(edit.overview().layout.Films.hideOnHome).toBe(true);
    change({
      action: "rename",
      kind: "services",
      path: [0],
      name: "Films",
      values: { hideOnHome: false, initiallyCollapsed: true },
    });
    expect(edit.overview().layout.Films).toMatchObject({ hideOnHome: false, initiallyCollapsed: true });
    expect(edit.overview().services[0].items[0].name).toBe("Plex");
  });

  it("gives a section an icon without moving it", () => {
    const names = () => displayOrder(edit.overview());
    change({ action: "addGroup", kind: "services", name: "Last", icon: "mdi-lan" });
    expect(edit.overview().layout.Last).toEqual({ icon: "mdi-lan" });
    const before = names();
    expect(before.indexOf("Last")).toBeGreaterThan(before.indexOf("Media"));
    change({ action: "addGroup", kind: "bookmarks", name: "Plain" });
    const all = names();
    change({ action: "layout", name: "Plain", values: { icon: "mdi-web" } });
    expect(names()).toEqual(all);
  });

  it("adds a bookmark and an entry to an empty file", () => {
    change({
      action: "save",
      kind: "bookmarks",
      parent: [0],
      name: "YouTube",
      entry: { main: { abbr: "YT", href: "https://youtube.com" } },
    });
    expect(get("bookmarks.yaml")).toMatch(/- YouTube:\n\s+- abbr: YT/);
    change({
      action: "save",
      kind: "hosts",
      parent: [],
      name: "PI",
      entry: {
        main: {
          type: "glances",
          url: "http://pi:61208",
          version: "4",
          disks: "/mnt/usb\n/ = System\n[Archive]\n/mnt/a\n/mnt/b = Films",
        },
      },
    });
    expect(get("hosts.yaml")).toBe(
      "- PI:\n    type: glances\n    url: http://pi:61208\n    version: 4\n    disks:\n      - /mnt/usb\n      - path: /\n        name: System\n      - path: /mnt/a\n        group: Archive\n      - path: /mnt/b\n        name: Films\n        group: Archive\n",
    );
  });

  it("keeps a file's permissions and closes new files to other users", () => {
    const mode = (name) => statSync(join(folder, name)).mode & 0o777;
    chmodSync(join(folder, "services.yaml"), 0o640);
    change({ action: "delete", kind: "services", path: [0] });
    expect(mode("services.yaml")).toBe(0o640);
    change({ action: "save", kind: "hosts", parent: [], name: "A", entry: { main: { type: "local" } } });
    expect(mode("hosts.yaml")).toBe(0o660);
  });

  it("refuses stale, invalid and unknown changes and leaves the files alone", () => {
    expect(reason(() => edit.apply({ revision: "old", action: "delete", kind: "services", path: [0] }))).toBe(
      "changed",
    );
    expect(reason(() => change({ action: "delete", kind: "services", path: [9] }))).toBe("changed");
    expect(reason(() => change({ action: "delete", kind: "../secret", path: [0] }))).toBe("shape");
    expect(reason(() => change({ action: "addGroup", kind: "services", name: "Media" }))).toBe("exists");
    expect(
      reason(() => change({ action: "save", kind: "services", parent: [0], name: "X", entry: { extra: "a: [" } })),
    ).toBe("yaml");
    expect(get("services.yaml")).toBe(services);
  });

  it("undoes changes one by one, a new file included", () => {
    change({ action: "delete", kind: "services", path: [0] });
    change({ action: "save", kind: "hosts", parent: [], name: "A", entry: { main: { type: "local" } } });
    files.undo();
    expect(edit.overview().hosts).toEqual([]);
    files.undo();
    expect(get("services.yaml")).toBe(services);
    expect(reason(() => files.undo())).toBe("nothing");
  });

  it("gives back untouched text when a whole file is edited", () => {
    const { text, secrets } = files.open("services.yaml");
    expect(files.close("services.yaml", text, secrets)).toBe(services);
    expect(reason(() => files.close("services.yaml", "a: __SPDPAGE_SECRET_99__", secrets))).toBe("secret");
  });
});

describe("backup", () => {
  it("contains no secret and keeps the ones in use when restored here", async () => {
    const zip = await backup.createBackup(null);
    for (const secret of ["PLEXKEY", "URLPASS", "HEADERKEY", "WEATHERKEY"]) {
      const { unzipSync, strFromU8 } = await import("fflate");
      expect(
        Object.values(unzipSync(zip))
          .map((data) => strFromU8(data))
          .join(),
      ).not.toContain(secret);
    }
    change({ action: "delete", kind: "services", path: [1] });
    const preview = await backup.restoreBackup(zip, { write: false });
    expect(preview.files.find((item) => item.name === "services.yaml").state).toBe("changed");
    expect(get("services.yaml")).not.toContain("AdGuard");
    expect((await backup.restoreBackup(zip, { write: true })).missing).toBe(0);
    expect(get("services.yaml")).toBe(services);
  });

  it("moves everything to an empty folder with the backup password", async () => {
    mkdirSync(join(folder, "themes", "mine"), { recursive: true });
    put("themes/mine/theme.css", ":root{}");
    const zip = await backup.createBackup("backup password");
    for (const name of ["services.yaml", "settings.yaml", "bookmarks.yaml", "widgets.yaml"]) rmSync(join(folder, name));
    rmSync(join(folder, "themes"), { recursive: true });
    expect((await backup.restoreBackup(zip, { write: false })).missing).toBe(4);
    await expect(backup.restoreBackup(zip, { password: "wrong one", write: true })).rejects.toMatchObject({
      code: "backupPassword",
    });
    await backup.restoreBackup(zip, { password: "backup password", write: true });
    expect(get("services.yaml")).toBe(services);
    expect(get("widgets.yaml")).toContain("WEATHERKEY");
    expect(get("themes/mine/theme.css")).toBe(":root{}");
  });

  it("ignores foreign paths and refuses other files", async () => {
    const { strToU8, zipSync } = await import("fflate");
    const evil = Buffer.from(
      zipSync({
        "manifest.json": strToU8('{"app":"SPDpage","format":1}'),
        "../evil.txt": strToU8("x"),
        "spdpage/edit-access.json": strToU8("{}"),
        "themes/a/../../b.css": strToU8("x"),
      }),
    );
    expect((await backup.restoreBackup(evil, { write: true })).files).toEqual([]);
    await expect(backup.restoreBackup(Buffer.from("no zip"), {})).rejects.toMatchObject({ code: "notBackup" });
  });
});

describe("moving by dragging", () => {
  const names = () => edit.overview().services.map((group) => [group.name, group.items.map((item) => item.name)]);
  const place = (path, parent, index) => change({ action: "place", kind: "services", path, parent, index });

  it("moves within a section, between sections and into a nested group, with comments", () => {
    put(
      "services.yaml",
      "- A:\n    - One: {}\n    - Two: # note\n        href: http://two\n    - Three: {}\n- B:\n    - Four: {}\n",
    );
    place([0, 0], [0], 3);
    expect(names()[0]).toEqual(["A", ["Two", "Three", "One"]]);
    place([0, 2], [0], 0);
    expect(names()[0]).toEqual(["A", ["One", "Two", "Three"]]);
    place([0, 1], [1], 0);
    expect(names()).toEqual([
      ["A", ["One", "Three"]],
      ["B", ["Two", "Four"]],
    ]);
    expect(get("services.yaml")).toContain("# note");
    place([0, 0], [1], 99);
    place([0, 0], [1], 0);
    expect(names()).toEqual([
      ["A", []],
      ["B", ["Three", "Two", "Four", "One"]],
    ]);
  });

  it("keeps keys and refuses to put a group into itself", () => {
    place([1, 0], [0, 1], 0);
    expect(names()[0][1]).toEqual(["Plex", "Inner"]);
    expect(get("services.yaml")).toContain("password: {{HOMEPAGE_VAR_DNS}}");
    expect(reason(() => place([0], [0, 1], 0))).toBe("shape");
    expect(reason(() => place([0, 1], [0, 1], 0))).toBe("shape");
  });
});

describe("forms for the header and the page", () => {
  it("edits a weather widget by its fields and keeps the rest", () => {
    put(
      "widgets.yaml",
      "- weatherapi: # my town\n    label: Oslo\n    latitude: 59.9\n    longitude: 10.7\n    apiKey: WEATHERKEY\n    format:\n      maximumFractionDigits: 1\n",
    );
    const [entry] = edit.overview().widgets;
    expect(entry.main).toMatchObject({ label: "Oslo", latitude: "59.9" });
    expect(entry.main.apiKey).toMatch(/^__SPDPAGE_SECRET_/);
    expect(entry.extra).toContain("maximumFractionDigits: 1");
    const main = { ...entry.main, label: "Bergen", latitude: "60.3913", units: "metric" };
    change({ action: "save", kind: "widgets", path: [0], parent: [], name: "weatherapi", entry: { ...entry, main } });
    const text = get("widgets.yaml");
    expect(text).toContain("# my town");
    expect(text).toContain("label: Bergen\n    latitude: 60.3913\n    longitude: 10.7\n");
    expect(text).toContain("apiKey: WEATHERKEY");
    expect(text).toContain("maximumFractionDigits: 1");
  });

  it("writes values one level deeper", () => {
    put("widgets.yaml", "- datetime:\n    format:\n      weekday: long\n      timeStyle: short\n");
    const [entry] = edit.overview().widgets;
    expect(entry.main).toEqual({ "format.timeStyle": "short" });
    const main = { "format.dateStyle": "long", "format.timeStyle": "", "format.hour12": "false" };
    change({ action: "save", kind: "widgets", path: [0], parent: [], name: "datetime", entry: { ...entry, main } });
    expect(get("widgets.yaml")).toBe(
      "- datetime:\n    format:\n      weekday: long\n      dateStyle: long\n      hour12: false\n",
    );
  });

  it("changes page settings in place", () => {
    put(
      "settings.yaml",
      "# mine\ntitle: Old # name\nproviders:\n  weatherapi: SECRETKEY\nquicklaunch:\n  hideInternetSearch: true\nlayout:\n  Media:\n    style: row\n",
    );
    expect(edit.overview().general).toEqual({
      title: "Old",
      "quicklaunch.hideInternetSearch": "true",
      sectionDisplay: "switches",
    });
    change({
      action: "general",
      values: {
        title: "New: page",
        language: "pl",
        hideVersion: "true",
        "quicklaunch.hideInternetSearch": "",
        bad: "x",
      },
    });
    const text = get("settings.yaml");
    expect(text).toContain('# mine\ntitle: "New: page" # name');
    expect(text).toContain("weatherapi: SECRETKEY");
    expect(text).toContain("language: pl\nhideVersion: true");
    expect(text).not.toContain("quicklaunch");
    expect(text).not.toContain("bad");
    expect(text).toContain("Media:\n    style: row");
  });

  it("changes the section display using compatible YAML flags and preserves independent collapse defaults", () => {
    put(
      "settings.yaml",
      "# mine\ndisableCollapse: true # original\ngroupsInitiallyCollapsed: true\nlayout:\n  Media:\n    initiallyCollapsed: true\n",
    );
    expect(edit.overview().general.sectionDisplay).toBe("expanded");
    change({ action: "general", values: { sectionDisplay: "headers" } });
    expect(get("settings.yaml")).toContain("disableCollapse: false # original");
    expect(get("settings.yaml")).toContain("hideSectionSwitches: true");
    expect(edit.overview().general.sectionDisplay).toBe("headers");
    expect(get("settings.yaml")).toContain("groupsInitiallyCollapsed: true");
    expect(get("settings.yaml")).toContain("    initiallyCollapsed: true");

    change({ action: "general", values: { sectionDisplay: "switches" } });
    expect(edit.overview().general.sectionDisplay).toBe("switches");
    expect(get("settings.yaml")).toContain("hideSectionSwitches: false");
    change({ action: "general", values: { sectionDisplay: "expanded" } });
    expect(edit.overview().general.sectionDisplay).toBe("expanded");
    expect(get("settings.yaml")).toContain("disableCollapse: true # original");
    expect(get("settings.yaml")).not.toContain("sectionDisplay:");
  });

  it("does not rewrite legacy flags on an unrelated save and rejects an invalid mode", () => {
    put("settings.yaml", "# old\ndisableCollapse: true\n");
    change({ action: "general", values: { sectionDisplay: "expanded", title: "Other" } });
    expect(get("settings.yaml")).toBe("# old\ndisableCollapse: true\ntitle: Other\n");
    const previous = get("settings.yaml");
    expect(reason(() => change({ action: "general", values: { sectionDisplay: "unknown" } }))).toBe("shape");
    expect(get("settings.yaml")).toBe(previous);
    put("settings.yaml", "# default\n");
    change({ action: "general", values: { sectionDisplay: "switches", title: "Other" } });
    expect(get("settings.yaml")).toContain("title: Other");
    expect(get("settings.yaml")).not.toMatch(/disableCollapse|hideSectionSwitches|sectionDisplay/);
  });

  it("starts from an empty settings file", () => {
    put("settings.yaml", "");
    change({ action: "general", values: { title: "Home", "quicklaunch.searchDescriptions": "true" } });
    expect(get("settings.yaml")).toBe("title: Home\nquicklaunch:\n  searchDescriptions: true\n");
  });
});

describe("hosts", () => {
  it("reads them from widgets.yaml until hosts.yaml exists", async () => {
    put(
      "widgets.yaml",
      `- resources:
    label: NAS1
    cpu: true
    memory: true
- resources:
    label: Docker disk
    disk: /mnt/docker
- resources:
    label: Disks
    disk: [/mnt/a, /mnt/b]
- glances:
    label: PI
    url: http://pi:61208
    disk: /
`,
    );
    const list = await hosts.hostConfigs();
    expect(list.map((host) => [host.name, host.type])).toEqual([
      ["NAS1", "local"],
      ["PI", "glances"],
    ]);
    expect(list[0].disks).toEqual([
      { path: "/mnt/docker", name: "Docker disk" },
      { path: "/mnt/a", name: undefined, group: "Disks" },
      { path: "/mnt/b", name: undefined, group: "Disks" },
    ]);
    put("hosts.yaml", "- NAS1:\n    disks:\n      - /mnt/a\n      - /mnt/other\n");
    expect((await hosts.hostConfigs())[0].disks.map((disk) => disk.group)).toEqual(["Disks", undefined]);
    put("hosts.yaml", "");
    put("widgets.yaml", "- glances:\n    label: PI\n    url: http://pi:61208\n    password: {{HOMEPAGE_VAR_PI}}\n");
    await hosts.importHosts();
    expect(get("hosts.yaml")).toContain("password: {{HOMEPAGE_VAR_PI}}\n    version: 3");
    put("hosts.yaml", "- Box:\n    disks:\n      - path: /\n        name: System\n");
    expect(await hosts.hostConfigs()).toEqual([{ name: "Box", type: "local", disks: [{ path: "/", name: "System" }] }]);
  });
});

describe("sorting bookmarks", () => {
  const links = `# mine
- Links:
    - GitHub: # code
        - href: https://github.com/
          showOn: home
    - Sonarr:
        - href: http://sonarr.local
- Empty: []
- Old:
    - Radarr:
        - href: http://radarr.local
`;
  const names = () => edit.overview().bookmarks.map(({ name, items }) => [name, items.map((item) => item.name)]);
  const sort = (groups) => change({ action: "sortLinks", groups });

  it("moves links as they are, adds sections with icons and drops those that became empty", () => {
    put("bookmarks.yaml", links);
    const before = get("settings.yaml");
    sort([
      { index: 0, links: [[0, 0]] },
      { index: 1, links: [] },
      { index: 2, links: [] },
      {
        index: null,
        name: "Films",
        icon: "mdi-movie-open",
        links: [
          [2, 0],
          [0, 1],
        ],
      },
    ]);
    expect(names()).toEqual([
      ["Links", ["GitHub"]],
      ["Empty", []],
      ["Films", ["Radarr", "Sonarr"]],
    ]);
    expect(get("bookmarks.yaml")).toContain("# mine");
    expect(get("bookmarks.yaml")).toContain("# code");
    expect(get("bookmarks.yaml")).toContain("showOn: home");
    expect(edit.overview().layout.Films).toEqual({ icon: "mdi-movie-open" });
    expect(edit.overview().order).toEqual(["Network", "Media", "Links", "Empty", "Old", "Films"]);
    files.undo();
    expect(get("bookmarks.yaml")).toBe(links);
    expect(get("settings.yaml")).toBe(before);
  });

  it("gives other names and icons, and leaves the icons that are there", () => {
    put("bookmarks.yaml", links);
    change({ action: "layout", name: "Links", values: { icon: "mdi-web" } });
    sort([
      { index: 0, name: "Old", icon: "mdi-star", links: [[0, 0]] },
      { index: 1, name: "Empty", icon: null, links: [] },
      {
        index: 2,
        name: "Links",
        icon: "mdi-star",
        links: [
          [2, 0],
          [0, 1],
        ],
      },
    ]);
    expect(names()).toEqual([
      ["Old", ["GitHub"]],
      ["Empty", []],
      ["Links", ["Radarr", "Sonarr"]],
    ]);
    expect(edit.overview().layout.Old).toEqual({ icon: "mdi-web" });
    expect(edit.overview().layout.Links).toEqual({ icon: "mdi-star" });
    sort([
      { index: 0, name: "Links", links: [] },
      { index: 1, links: [] },
      {
        index: 2,
        name: "Old",
        links: [
          [0, 0],
          [2, 0],
          [2, 1],
        ],
      },
    ]);
    expect(names()).toEqual([
      ["Empty", []],
      ["Old", ["GitHub", "Radarr", "Sonarr"]],
    ]);
    expect(get("settings.yaml").match(/^ {2}Old:/gm)).toHaveLength(1);
  });

  it("renames to a name left in the layout by a section that is gone, and mends a layout with one name twice", () => {
    put("bookmarks.yaml", links);
    put("settings.yaml", "layout:\n  Links:\n    icon: mdi-lan\n  Gone:\n    icon: mdi-web\n");
    change({ action: "rename", kind: "bookmarks", path: [0], name: "Gone" });
    expect(get("settings.yaml")).toBe("layout:\n  Gone:\n    icon: mdi-lan\n");
    expect(reason(() => change({ action: "rename", kind: "bookmarks", path: [0], name: "Old" }))).toBe("exists");
    put("settings.yaml", "layout:\n  Gone:\n    icon: mdi-lan\n  Gone:\n    icon: mdi-web\n");
    change({ action: "rename", kind: "bookmarks", path: [0], name: "Mine", values: { icon: "mdi-star" } });
    expect(edit.overview().layout.Mine).toEqual({ icon: "mdi-star" });
    expect(get("settings.yaml")).not.toContain("Gone");
  });

  it("never loses or doubles a link", () => {
    put("bookmarks.yaml", links);
    const rest = [
      { index: 1, links: [] },
      { index: 2, links: [[2, 0]] },
    ];
    expect(reason(() => sort([{ index: 0, links: [[0, 0]] }, ...rest]))).toBe("changed");
    expect(
      reason(() =>
        sort([
          {
            index: 0,
            links: [
              [0, 0],
              [0, 0],
              [0, 1],
            ],
          },
          ...rest,
        ]),
      ),
    ).toBe("changed");
    expect(
      reason(() =>
        sort([
          {
            index: null,
            name: "Old",
            links: [
              [0, 0],
              [0, 1],
            ],
          },
          { index: 0, links: [] },
          ...rest,
        ]),
      ),
    ).toBe("exists");
    expect(get("bookmarks.yaml")).toBe(links);
  });
});

describe("header widgets", () => {
  it("get a place and an order, and keep the place when edited", () => {
    put(
      "widgets.yaml",
      "- search:\n    provider: google\n- logo: # mine\n    href: http://a\n- datetime:\n    text_size: xl\n",
    );
    const arrange = (rows) => change({ action: "arrange", kind: "widgets", rows });
    arrange([{ index: 2, side: "left" }, { index: 0 }, { index: 1, side: "center" }]);
    const widgets = () => edit.overview().widgets.map(({ name, side }) => [name, side]);
    expect(widgets()).toEqual([
      ["datetime", "left"],
      ["search", undefined],
      ["logo", "center"],
    ]);
    expect(get("widgets.yaml")).toContain("# mine");
    const logo = edit.overview().widgets[2];
    expect(logo.extra).toBe("");
    change({
      action: "save",
      kind: "widgets",
      path: [2],
      parent: [],
      name: "logo",
      entry: { main: { ...logo.main, label: "A" }, extra: "" },
    });
    expect(widgets()[2]).toEqual(["logo", "center"]);
    expect(reason(() => arrange([{ index: 0 }, { index: 0 }, { index: 1 }]))).toBe("changed");
    expect(reason(() => arrange([{ index: 0, side: "up" }, { index: 1 }, { index: 2 }]))).toBe("shape");
  });
});

it("persists the selected Speedtest history count without revealing or replacing a saved token", () => {
  put(
    "services.yaml",
    "- Network:\n    - Speedtest:\n        href: http://speedtest.local\n        widget:\n          type: speedtest\n          url: http://speedtest.local\n          version: 2\n          key: SECRET-SPEEDTEST\n          extended: true\n          showCount: 4\n",
  );
  const speedtest = edit.overview().services[0].items[0];
  expect(speedtest.widget.values.showCount).toBe("4");
  expect(JSON.stringify(speedtest)).not.toContain("SECRET-SPEEDTEST");
  change({
    action: "save",
    kind: "services",
    path: speedtest.path,
    parent: [0],
    name: speedtest.name,
    entry: {
      ...speedtest,
      widget: { ...speedtest.widget, values: { ...speedtest.widget.values, showCount: "9" } },
    },
  });
  expect(get("services.yaml")).toMatch(/showCount: 9/);
  expect(get("services.yaml")).toContain("SECRET-SPEEDTEST");
  expect(edit.overview().services[0].items[0].widget.values.showCount).toBe("9");
});

it("preserves PeaNUT credentials and writes chosen metrics and chart switches", () => {
  put(
    "services.yaml",
    "- Power:\n    - UPS:\n        href: http://peanut.local\n        widget:\n          type: peanut\n          url: http://peanut.local\n          key: ups\n          username: monitor\n          password: SECRET-UPS\n          fields: [battery_charge, ups_status]\n          extended: true\n          peanutDetails: battery.runtime\n",
  );
  const ups = edit.overview().services[0].items[0];
  expect(ups.widget.values.peanutDetails).toBe("battery.runtime");
  expect(JSON.stringify(ups)).not.toContain("SECRET-UPS");
  change({
    action: "save",
    kind: "services",
    path: ups.path,
    parent: [0],
    name: ups.name,
    entry: {
      ...ups,
      widget: {
        ...ups.widget,
        values: { ...ups.widget.values, peanutDetails: "none", peanutCharts: "input.voltage,ups.load" },
      },
    },
  });
  const result = get("services.yaml");
  expect(result).toContain("SECRET-UPS");
  expect(result).toContain("peanutDetails: none");
  expect(result).toContain("peanutCharts: input.voltage,ups.load");
  expect(edit.overview().services[0].items[0].widget.fields).toEqual(["battery_charge", "ups_status"]);
});

it("persists Netdata multiselect and independent chart choices without changing connection URL", () => {
  put(
    "services.yaml",
    "- Monitoring:\n    - Netdata:\n        href: http://netdata.local\n        widget:\n          type: netdata\n          url: http://netdata.local\n          fields: [warnings, criticals]\n",
  );
  const item = edit.overview().services[0].items[0];
  const values = {
    ...item.widget.values,
    extended: "true",
    netdataHosts: JSON.stringify(["@local", "child-guid"]),
    netdataReadings: JSON.stringify([JSON.stringify(["child-guid", "system.cpu"])]),
    netdataCharts: "[]",
    netdataPeriod: "900",
    netdataTrafficUnit: "MB/s",
  };
  change({
    action: "save",
    kind: "services",
    path: item.path,
    parent: [0],
    name: item.name,
    entry: { ...item, widget: { ...item.widget, values } },
  });
  const saved = edit.overview().services[0].items[0].widget;
  expect(saved.values.netdataHosts).toBe(values.netdataHosts);
  expect(saved.values.netdataReadings).toBe(values.netdataReadings);
  expect(saved.values.netdataCharts).toBe("[]");
  expect(saved.values.netdataPeriod).toBe("900");
  expect(saved.values.netdataTrafficUnit).toBe("MB/s");
  expect(saved.fields).toEqual(["warnings", "criticals"]);
});

it("persists separate Uptime Kuma filters, sample count and switches as valid YAML", () => {
  put(
    "services.yaml",
    "- Network:\n    - Kuma:\n        href: http://kuma.local\n        widget:\n          type: uptimekuma\n          url: http://kuma.local\n          slug: public\n          extended: true\n          kumaHistory: false\n          kumaChart: true\n          kumaGroups: LAN\n          kumaHistoryCount: 25\n",
  );
  const kuma = edit.overview().services[0].items[0];
  expect(kuma.widget.values.kumaHistory).toBe("false");
  change({
    action: "save",
    kind: "services",
    path: kuma.path,
    parent: [0],
    name: kuma.name,
    entry: {
      ...kuma,
      widget: {
        ...kuma.widget,
        values: { ...kuma.widget.values, kumaMonitors: "NAS, 11", kumaHistoryCount: "100", kumaStatus: "false" },
      },
    },
  });
  expect(get("services.yaml")).toMatch(/kumaHistoryCount: 100/);
  expect(get("services.yaml")).toMatch(/kumaHistory: false/);
  expect(get("services.yaml")).toMatch(/kumaChart: true/);
  expect(get("services.yaml")).toMatch(/kumaStatus: false/);
  expect(edit.overview().services[0].items[0].widget.values.kumaMonitors).toBe("NAS, 11");
});

it("saves server monitoring selections, the row limit and read-only credentials", () => {
  put(
    "services.yaml",
    "- Network:\n    - Maps:\n        widget:\n          type: netmap\n          url: http://netmap.local\n          key: SECRET-NETMAP\n          extended: true\n",
  );
  const entry = edit.overview().services[0].items[0];
  expect(JSON.stringify(entry)).not.toContain("SECRET-NETMAP");
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: {
        ...entry.widget,
        values: { ...entry.widget.values, serverDetails: "none", serverSelection: "1,4", serverLimit: "35" },
      },
    },
  });
  const result = get("services.yaml");
  expect(result).toContain("SECRET-NETMAP");
  expect(result).toContain("serverDetails: none");
  expect(result).toContain("serverSelection: 1,4");
  expect(result).toContain("serverLimit: 35");
  expect(edit.overview().services[0].items[0].widget.values.serverLimit).toBe("35");
});

it("persists backup extended switches and row limits as native YAML", () => {
  put(
    "services.yaml",
    "- Backups:\n    - PBS:\n        href: http://pbs.local\n        widget:\n          type: proxmoxbackupserver\n          url: http://pbs.local\n          username: reader\n          password: SECRET-PBS\n          extended: true\n          showCount: 5\n          backupHistory: false\n",
  );
  const item = edit.overview().services[0].items[0];
  change({
    action: "save",
    kind: "services",
    path: item.path,
    parent: [0],
    name: item.name,
    entry: {
      ...item,
      widget: {
        ...item.widget,
        values: { ...item.widget.values, showCount: "10", backupJobs: "false", backupHistory: "true" },
      },
    },
  });
  const result = get("services.yaml");
  expect(result).toMatch(/showCount: 10/);
  expect(result).toMatch(/backupJobs: false/);
  expect(result).toMatch(/backupHistory: true/);
  expect(result).toContain("SECRET-PBS");
});

it("persists media extension choices without revealing or replacing credentials", () => {
  put(
    "services.yaml",
    "- Media:\n    - Bazarr:\n        href: http://bazarr.local\n        widget:\n          type: bazarr\n          url: http://bazarr.local\n          key: SECRET-BAZARR\n          extended: true\n          showCount: 4\n          mediaDetails: bazarr.missingEpisodes\n",
  );
  const entry = edit.overview().services[0].items[0];
  expect(entry.widget.values.mediaDetails).toBe("bazarr.missingEpisodes");
  expect(JSON.stringify(entry)).not.toContain("SECRET-BAZARR");
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: { ...entry.widget, values: { ...entry.widget.values, showCount: "9", mediaDetails: "none" } },
    },
  });
  expect(get("services.yaml")).toMatch(/showCount: 9/);
  expect(get("services.yaml")).toContain("mediaDetails: none");
  expect(get("services.yaml")).toContain("SECRET-BAZARR");
});

it("persists independent metric-history chart selection without changing configured compact fields", () => {
  put(
    "services.yaml",
    "- Network:\n    - Router:\n        href: http://fritz.box\n        widget:\n          type: fritzbox\n          url: http://fritz.box\n          fields: [uptime]\n          extended: true\n",
  );
  const item = edit.overview().services[0].items[0];
  change({
    action: "save",
    kind: "services",
    path: item.path,
    parent: [0],
    name: item.name,
    entry: {
      ...item,
      widget: { ...item.widget, values: { ...item.widget.values, metricHistory: "fritzbox.down,fritzbox.up" } },
    },
  });
  const result = edit.overview().services[0].items[0].widget;
  expect(result.values.metricHistory).toBe("fritzbox.down,fritzbox.up");
  expect(result.fields).toEqual(["uptime"]);
  expect(get("services.yaml")).toContain("url: http://fritz.box");
});

it("persists privacy opt-in and list count for RomM without exposing or altering a saved token", () => {
  put(
    "services.yaml",
    "- Games:\n    - RomM:\n        href: http://romm.local\n        widget:\n          type: romm\n          url: http://romm.local\n          key: SECRET-ROMM\n          extended: true\n          showCount: 4\n          mediaDetails: ext_readingGamePlatforms\n",
  );
  const entry = edit.overview().services[0].items[0];
  expect(entry.widget.values.mediaDetails).toBe("ext_readingGamePlatforms");
  expect(JSON.stringify(entry)).not.toContain("SECRET-ROMM");
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: {
        ...entry.widget,
        values: {
          ...entry.widget.values,
          showCount: "8",
          mediaDetails: "ext_readingGamePlatforms,ext_readingNamedPlatforms",
        },
      },
    },
  });
  expect(get("services.yaml")).toMatch(/showCount: 8/);
  expect(get("services.yaml")).toContain("ext_readingGamePlatforms,ext_readingNamedPlatforms");
  expect(get("services.yaml")).toContain("SECRET-ROMM");
});

it("round-trips extended operation switches and a numeric row limit for UptimeRobot without exposing the API key", () => {
  put(
    "services.yaml",
    "- Monitoring:\n    - Robot:\n        widget:\n          type: uptimerobot\n          url: https://api.uptimerobot.com\n          key: SECRET-ROBOT\n          extended: true\n",
  );
  const entry = edit.overview().services[0].items[0];
  expect(JSON.stringify(entry)).not.toContain("SECRET-ROBOT");
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: {
        ...entry.widget,
        values: { ...entry.widget.values, opsDetails: "status,names,response", opsLimit: "12" },
      },
    },
  });
  const yaml = get("services.yaml");
  expect(yaml).toContain("opsDetails: status,names,response");
  expect(yaml).toContain("opsLimit: 12");
  expect(yaml).toContain("SECRET-ROBOT");
  expect(edit.overview().services[0].items[0].widget.values.opsLimit).toBe("12");
});

it("round-trips private aggregate detail selections and chart choices, preserving secret credentials", () => {
  put(
    "services.yaml",
    "- Knowledge:\n    - Paperless:\n        widget:\n          type: paperlessngx\n          url: https://paperless.local\n          key: SECRET-PAPERLESS\n          extended: true\n",
  );
  const entry = edit.overview().services[0].items[0];
  expect(JSON.stringify(entry)).not.toContain("SECRET-PAPERLESS");
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: {
        ...entry.widget,
        values: { ...entry.widget.values, knowledgeDetails: "tag_count,pdf", metricHistory: "none" },
      },
    },
  });
  const yaml = get("services.yaml");
  expect(yaml).toContain("knowledgeDetails: tag_count,pdf");
  expect(yaml).toContain("metricHistory: none");
  expect(yaml).toContain("SECRET-PAPERLESS");
});

it("round-trips extended APC telemetry readings when standard view is selected", () => {
  put(
    "services.yaml",
    "- Hardware:\n    - UPS:\n        widget:\n          type: apcups\n          url: tcp://ups.local:3551\n          extended: true\n",
  );
  const entry = edit.overview().services[0].items[0];
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: {
        ...entry.widget,
        values: { ...entry.widget.values, extended: "", opsDetails: "status,inputVoltage,outputVoltage" },
      },
    },
  });
  const yaml = get("services.yaml");
  expect(yaml).toContain("opsDetails: status,inputVoltage,outputVoltage");
  expect(edit.overview().services[0].items[0].widget.values.opsDetails).toBe("status,inputVoltage,outputVoltage");
});

it("persists quote details independently of the configured watchlist", () => {
  put(
    "services.yaml",
    "- Quotes:\n    - Stocks:\n        widget:\n          type: stocks\n          key: SECRET-QUOTE\n          watchlist: [AAPL]\n          extended: true\n",
  );
  const item = edit.overview().services[0].items[0];
  change({
    action: "save",
    kind: "services",
    path: item.path,
    parent: [0],
    name: item.name,
    entry: { ...item, widget: { ...item.widget, values: { ...item.widget.values, quoteDetails: "high,change" } } },
  });
  expect(edit.overview().services[0].items[0].widget.values.quoteDetails).toBe("high,change");
  expect(get("services.yaml")).toContain("SECRET-QUOTE");
  expect(get("services.yaml")).toContain("AAPL");
});

it("saves independent Glances details without replacing the originally configured subview", () => {
  put(
    "services.yaml",
    "- Monitoring:\n    - Glances:\n        widget:\n          type: glances\n          url: http://glances.local\n          metric: fs:/mnt/data\n          version: 5\n",
  );
  const entry = edit.overview().services[0].items[0];
  change({
    action: "save",
    kind: "services",
    path: entry.path,
    parent: [0],
    name: entry.name,
    entry: {
      ...entry,
      widget: {
        ...entry.widget,
        values: { ...entry.widget.values, extended: "true", opsDetails: "cpuBreakdown,networkDetails", opsLimit: "14" },
      },
    },
  });
  const yaml = get("services.yaml");
  expect(yaml).toContain("metric: fs:/mnt/data");
  expect(yaml).toContain("opsDetails: cpuBreakdown,networkDetails");
  expect(yaml).toContain("opsLimit: 14");
});

it("persists Netdata agents and rejects unsafe endpoint config without modifying the widget", () => {
  put(
    "services.yaml",
    "- Monitoring:\n    - Netdata:\n        widget:\n          type: netdata\n          url: http://netdata.local\n          key: SECRET-NETDATA\n",
  );
  const item = edit.overview().services[0].items[0];
  const values = {
    ...item.widget.values,
    netdataAgents: "PC = http://192.168.10.3:19999\nLAPTOP = https://100.64.10.4:19999",
  };
  const request = (next) => ({
    action: "save",
    kind: "services",
    path: item.path,
    parent: [0],
    name: item.name,
    entry: { ...item, widget: { ...item.widget, values: next } },
  });
  change(request(values));
  expect(edit.overview().services[0].items[0].widget.values.netdataAgents).toBe(values.netdataAgents);
  expect(get("services.yaml")).toContain("SECRET-NETDATA");
  const before = get("services.yaml");
  expect(reason(() => change(request({ ...values, netdataAgents: "Bad = http://169.254.169.254:19999" })))).toBe(
    "shape",
  );
  expect(get("services.yaml")).toEqual(before);
});
