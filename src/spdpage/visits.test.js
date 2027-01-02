import { expect, it } from "vitest";

import { extendedTypes } from "./extended/kinds";
import { readers } from "./extended/readers";
import { matches, settingsPlaces } from "./search-places";
import { lasted, spanOf } from "./spans";
import { en, pl } from "./text";
import { BREAK, visited } from "./visits";

it("starts a new visit only after a longer break", () => {
  expect(visited({}, 1000)).toEqual({ seen: 1000, since: null, cleared: [] });
  const now = { seen: 1000, since: 10, cleared: ["a"] };
  expect(visited(now, 1000 + BREAK)).toEqual({ ...now, seen: 1000 + BREAK });
  expect(visited(now, 1001 + BREAK)).toEqual({ seen: 1001 + BREAK, since: 1000, cleared: [] });
});

it("says how long and when", () => {
  expect([0.4, 12, 60, 125, 1440, 1600].map(lasted)).toEqual(["1 min", "12 min", "1 h", "2 h 5 min", "1 d", "1 d 2 h"]);
  const at = (day, hour) => new Date(2026, 0, day, hour, 5).getTime();
  const now = new Date(2026, 0, 3);
  expect(spanOf(at(3, 3), at(3, 4), "pl", {}, now)).toBe("03:05–04:05");
  expect(spanOf(at(2, 3), at(2, 4), "pl", {}, now)).toBe("2 sty, 03:05–04:05");
  expect(spanOf(at(2, 3), at(3, 4), "pl", {}, now)).toBe("2 sty, 03:05 – 3 sty, 04:05");
});

it("finds settings by any part of a word, with or without accents", () => {
  expect(matches("Tapeta", "tap")).toBe(3);
  expect(matches("Motyw i tapeta", "tap")).toBe(2);
  expect(matches("Układ strony", "uklad")).toBe(3);
  expect(matches("Język i dostęp", "stęp")).toBe(1);
  expect(matches("Zegar", " ")).toBe(0);
  expect(matches("Zegar (24)", "(2")).toBe(2);
});

it("knows the name of every setting it offers", () => {
  const keys = Object.values(settingsPlaces).flatMap(([title, items]) => [title, ...items]);
  expect(keys.filter((key) => !en[key] || !pl[key])).toEqual([]);
});

it("keeps the list of extended tiles in step with their readers", () => {
  // These extended views read through the widget proxy or a dedicated authenticated endpoint.
  expect(extendedTypes.filter((type) => !Object.hasOwn(readers, type))).toEqual([
    "paperlessngx",
    "changedetectionio",
    "miniflux",
    "qbittorrent",
    "peanut",
    "netdata",
    "netmap",
    "checkmk",
    "beszel",
    "scrutiny",
    "truenas",
  ]);
  expect(Object.keys(readers).filter((type) => !extendedTypes.includes(type))).toEqual([]);
});
