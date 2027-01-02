import { describe, expect, it } from "vitest";

import { expectWidgetConfigShape } from "test-utils/widget-config";

import widget from "./widget";

describe("yourspotify widget config", () => {
  it("exports a valid widget config", () => {
    expectWidgetConfigShape(widget);
  });
});

it("maps only aggregate values and distinguishes valid empty totals from malformed responses", () => {
  const raw = (value) => Buffer.from(JSON.stringify(value));
  expect(widget.mappings.songs.map(raw([]))).toBe(0);
  expect(widget.mappings.songs.map(raw([{}]))).toBeNull();
  expect(widget.mappings.time.map(raw([{ count: 500 }]))).toBe(500);
  expect(widget.mappings.artists.map(raw([{ artists: [{ name: "PRIVATE_ARTIST", id: "PRIVATE_ID" }] }]))).toBe(1);
});
