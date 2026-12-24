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

  it("gives search one place, also when an earlier version left two", () => {
    const search = (values) => {
      const { searchTop, searchBox } = normalizeAppearance(values);
      return [searchTop, searchBox];
    };
    expect(search({ searchTop: "off", searchBox: "short" })).toEqual(["auto", "short"]);
    expect(search({ searchTop: "auto", searchBox: "off" })).toEqual(["icon", "short"]);
    expect(search({ searchTop: "off", searchBox: "off" })).toEqual(["off", "off"]);
    expect(search({ searchTop: "full", searchBox: "short" })).toEqual(["full", "short"]);
  });

  it("reads where links stood in earlier versions", () => {
    expect(normalizeAppearance({ bookmarks: "menu", places: { A: "top" } })).toEqual(defaults);
    expect(normalizeAppearance({ bookmarks: "sections" }).bookmarks).toBe("bottom");
    expect(normalizeAppearance({ bookmarks: "below" }).bookmarks).toBe("below");
  });
});
