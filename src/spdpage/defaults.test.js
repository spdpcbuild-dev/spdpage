import { describe, expect, it } from "vitest";

import { defaults, normalizeAppearance } from "./defaults";

describe("normalizeAppearance", () => {
  it("falls back for missing or damaged input", () => {
    for (const input of [undefined, null, "x", 3, []]) expect(normalizeAppearance(input)).toEqual(defaults);
  });

  it("keeps valid values and limits numbers", () => {
    expect(normalizeAppearance({ theme: "orbit", blur: 999, dim: -5, icons: "color", layout: "columns" })).toEqual({
      ...defaults,
      theme: "orbit",
      blur: 40,
      dim: 0,
      icons: "color",
      layout: "columns",
    });
  });

  it("rejects paths, unknown choices and unknown keys", () => {
    const result = normalizeAppearance({
      theme: "../../etc",
      wallpaper: "upload:../../secret.png",
      icons: "x",
      blur: "abc",
      extra: 1,
    });
    expect(result).toEqual(defaults);
  });

  it("reads place and size of the search from the two settings of earlier versions", () => {
    const search = (values) => {
      const { searchPlace, searchSize } = normalizeAppearance(values);
      return [searchPlace, searchSize];
    };
    expect(search({ searchTop: "off", searchBox: "short" })).toEqual(["row", "short"]);
    expect(search({ searchTop: "auto", searchBox: "full" })).toEqual(["row", "fill"]);
    expect(search({ searchTop: "auto", searchBox: "off" })).toEqual(["name", "icon"]);
    expect(search({ searchTop: "off", searchBox: "off" })[0]).toBe("off");
    expect(search({ searchTop: "full", searchBox: "short" })).toEqual(["name", "large"]);
    expect(search({ searchPlace: "row", searchSize: "icon", searchTop: "full" })).toEqual(["row", "icon"]);
  });

  it("reads where links stood in earlier versions", () => {
    expect(normalizeAppearance({ bookmarks: "menu", places: { A: "top" } })).toEqual(defaults);
    expect(normalizeAppearance({ bookmarks: "sections" }).bookmarks).toBe("bottom");
    expect(normalizeAppearance({ bookmarks: "below" }).bookmarks).toBe("below");
  });

  it("remembers which style was chosen", () => {
    expect(normalizeAppearance({}).style).toBe("");
    expect(normalizeAppearance({ style: ` ${"a".repeat(50)}` }).style).toBe("a".repeat(40));
    expect(normalizeAppearance({ style: 5 }, { ...defaults, style: "Mine" }).style).toBe("Mine");
  });

  it("takes only an address of the web for Dozzle and clean choices of containers", () => {
    const of = (dozzleLink) =>
      normalizeAppearance({ dozzleLink }, { ...defaults, dozzleLink: "http://old" }).dozzleLink;
    expect(defaults.dozzleLink).toBe("");
    expect(of(" https://dozzle.example.com/ ")).toBe("https://dozzle.example.com");
    expect(of("")).toBe("");
    expect(["javascript:alert(1)", "dozzle", 5].map(of)).toEqual(["http://old", "http://old", "http://old"]);
    expect(normalizeAppearance({ updatesOf: { a: "x", b: 5, c: "" } }).updatesOf).toEqual({ a: "x" });
    expect(normalizeAppearance({ updatesOf: "x" }).updatesOf).toEqual({});
  });
});
