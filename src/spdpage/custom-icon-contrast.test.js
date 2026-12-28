import { describe, expect, it } from "vitest";

import { readablePixels } from "./custom-icon-contrast";

function picture(r, g, b, transparent = true) {
  const pixels = new Uint8ClampedArray(16 * 16 * 4);
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      if (transparent && (x < 3 || y < 3 || x >= 13 || y >= 13)) continue;
      pixels.set([r, g, b, 255], (y * 16 + x) * 4);
    }
  }
  return pixels;
}

describe("custom icon contrast", () => {
  it("makes a black transparent icon readable in a dark theme without changing the source", () => {
    const source = picture(0, 0, 0);
    const original = source.slice();
    const idx = (5 * 16 + 5) * 4;
    const { pixels, edge } = readablePixels(source, 16, 16, "dark");
    expect(pixels[idx]).toBeGreaterThan(190);
    expect(pixels[idx + 3]).toBe(255);
    expect(pixels[3]).toBe(0);
    expect(edge).toBe(false);
    expect(source).toEqual(original);
    expect(readablePixels(source, 16, 16, "light")).toEqual({ pixels: null, edge: false });
  });

  it("darkens white drawings on light themes", () => {
    const source = picture(250, 250, 250);
    const { pixels } = readablePixels(source, 16, 16, "light");
    expect(pixels[(5 * 16 + 5) * 4]).toBeLessThan(80);
    expect(readablePixels(source, 16, 16, "dark")).toEqual({ pixels: null, edge: false });
  });

  it("preserves opaque pictures and their internal contrast", () => {
    const source = picture(5, 5, 5, false);
    expect(readablePixels(source, 16, 16, "dark")).toEqual({ pixels: null, edge: true });
  });

  it("does not recolour already readable icons", () => {
    const source = picture(115, 145, 210);
    expect(readablePixels(source, 16, 16, "dark")).toEqual({ pixels: null, edge: false });
    expect(readablePixels(source, 16, 16, "light")).toEqual({ pixels: null, edge: false });
  });
});
