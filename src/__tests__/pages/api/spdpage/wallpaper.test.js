import { describe, expect, it, vi } from "vitest";

vi.mock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn() }) }));

import { imageType } from "pages/api/spdpage/wallpaper";

describe("imageType", () => {
  it("recognises images by their content", () => {
    expect(imageType(Buffer.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("jpg");
    expect(imageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe("png");
    expect(imageType(Buffer.from("RIFF0000WEBPVP8 "))).toBe("webp");
  });

  it("refuses SVG, HTML and short files", () => {
    for (const text of ["<svg onload=alert(1)>", "<!doctype html><html>", "x"]) {
      expect(imageType(Buffer.from(text))).toBeNull();
    }
  });
});
