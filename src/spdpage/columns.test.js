import { expect, it } from "vitest";

import { partsFor, partsNear } from "./columns";

it("gives usual sections equal columns, as many as fit", () => {
  expect(partsFor([0, 0, 0, 0, 0, 0], 1400)).toEqual({ most: 12, least: 3, tracks: 12, parts: [3, 3, 3, 3, 3, 3] });
  expect(partsFor([0, 0], 1400)).toMatchObject({ tracks: 6, parts: [3, 3] }); // two share the whole width
});

it("keeps chosen widths within the page", () => {
  expect(partsFor([99, 0, 1], 1400).parts).toEqual([12, 3, 3]);
  expect(partsFor([6, 0], 380)).toMatchObject({ tracks: 3, parts: [3, 3] }); // one column on a phone
  expect(partsFor([2, 0, 0], 1360)).toMatchObject({ least: 2, tracks: 8, parts: [2, 3, 3] });
  expect(partsFor([2, 0, 0], 1032)).toMatchObject({ least: 3, parts: [3, 3, 3] }); // it would be too narrow
});

it("finds the width nearest to the pointer", () => {
  const all = [0, 0, 0, 0, 0, 0];
  expect(partsNear(all, 0, 340, 1400)).toBe(3);
  expect(partsNear(all, 0, 690, 1400)).toBe(6);
  expect(partsNear(all, 0, 5000, 1400)).toBe(12);
  expect(partsNear(all, 0, 0, 1400)).toBe(3);
});
