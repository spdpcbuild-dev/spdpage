import { readFileSync } from "fs";

import { describe, expect, it } from "vitest";

import { contrast, normalizeOwn, onAccent, ownCss, ownFromCss, starting } from "./own-theme";

describe("own theme", () => {
  it("reads a theme and writes the same main colours", () => {
    for (const id of ["nebula", "orbit", "aurora", "glass", "sahara"]) {
      const css = readFileSync(`public/spdpage/themes/${id}/theme.css`, "utf8");
      const mode = ["glass", "sahara"].includes(id) ? "light" : "dark";
      const values = ownFromCss(css, mode);
      const again = ownCss(values);
      for (const name of ["ink", "muted", "accent", "base", "solid", "radius"]) {
        const read = (text) => new RegExp(`--sp-${name}:\\s*([^;]+);`).exec(text)[1];
        expect(read(again)).toBe(read(css));
      }
      expect(ownFromCss(again, mode)).toEqual(values);
    }
  });

  it("drops bad values, so nothing foreign gets into the file", () => {
    expect(normalizeOwn({ ink: "red;} body{", radius: "x", panelAlpha: 500 })).toEqual({
      ...starting,
      panelAlpha: 100,
    });
    expect(normalizeOwn(null)).toEqual(starting);
  });

  it("chooses readable text for the accent", () => {
    for (const accent of ["#000000", "#ffffff", "#5ceba5", "#a84820", "#808080"]) {
      expect(contrast(accent, onAccent(accent))).toBeGreaterThan(4);
    }
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  });
});
