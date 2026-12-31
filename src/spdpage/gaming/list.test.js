import { expect, it } from "vitest";

import { linesFor, listColumns, pictureColumns } from "./list";

it("chooses columns that leave the fewest holes", () => {
  expect(listColumns(4, 890)).toBe(2);
  expect(listColumns(3, 890)).toBe(3);
  expect(listColumns(5, 890)).toBe(3);
  expect(listColumns(6, 890)).toBe(3);
  expect(listColumns(2, 890)).toBe(2);
  expect(listColumns(4, 430)).toBe(1);
  expect(listColumns(1, 890)).toBe(1);
});

it("keeps small pictures readable, in even lines", () => {
  expect(pictureColumns(11, 430)).toBe(6);
  expect(pictureColumns(6, 380)).toBe(6);
  expect(pictureColumns(13, 380)).toBe(7);
  expect(pictureColumns(11, 880)).toBe(11);
});

it("shows as many lines as fit, never fewer than asked for", () => {
  expect(linesFor(300, 70, 2, 10)).toBe(4);
  expect(linesFor(60, 70, 1, 10)).toBe(1);
  expect(linesFor(5000, 70, 2, 10)).toBe(10);
  expect(linesFor(0, 0, 2, 10)).toBe(2); // not measured yet
});
