import { expect, it } from "vitest";

import { countOf } from "./amounts";
import { fitting, heightFor, rowsFor } from "./gallery";

it("places photos without holes, as big as the place allows", () => {
  expect(rowsFor(6, 430, 640)).toEqual([2, 2, 2]);
  expect(rowsFor(6, 430, 210)).toEqual([3, 3]);
  expect(rowsFor(5, 430, 400)).toEqual([2, 3]);
  expect(rowsFor(1, 430, 640)).toEqual([1]);
  expect(rowsFor(0, 430, 640)).toEqual([]);
  for (let count = 1; count <= 30; count += 1)
    expect(rowsFor(count, 430, 640).reduce((sum, size) => sum + size, 0)).toBe(count);
});

it("takes as many photos as fill the place", () => {
  expect(fitting(430, 640)).toBe(24);
  expect(fitting(430, heightFor(8, 430))).toBe(8);
  expect(fitting(60, 60)).toBe(1);
});

it("reads the number chosen for a tile", () => {
  expect(countOf({ showCount: "4" }, 20)).toBe(4);
  expect(countOf({ showCount: 99 }, 20)).toBe(20);
  for (const showCount of [undefined, "", "0", "-2", "many", null]) expect(countOf({ showCount }, 20)).toBe(null);
});
