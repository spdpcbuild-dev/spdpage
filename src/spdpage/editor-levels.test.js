import { expect, it } from "vitest";

import { depthOf, upFrom } from "./editor-levels";

const group = (name, ...path) => ({ group: true, name, path, items: [] });
const data = { services: [group("Media", 0), group("Games", 1)], bookmarks: [group("Links", 0)] };
const tile = { page: "service", entry: { name: "Plex", path: [1, 2, 0] } };

it("goes from a tile to its section, then to the list, then out", () => {
  const section = upFrom(tile, data);
  expect(section).toEqual({ page: "home", group: "Games", within: [1, 2], item: "Plex" });
  expect(upFrom(section, data)).toEqual({ page: "home" });
  expect(upFrom({ page: "home" }, data)).toBeNull();
  expect(depthOf(tile, data)).toBe(3);
});

it("goes from a new entry and from the look of a section to that section", () => {
  expect(upFrom({ page: "bookmark", parent: [0] }, data)).toMatchObject({ page: "bookmarks", group: "Links" });
  expect(upFrom({ page: "group", kind: "services", entry: data.services[0] }, data)).toMatchObject({
    page: "home",
    group: "Media",
  });
});

it("goes from other pages to their lists", () => {
  for (const [page, list] of [
    ["host", "hosts"],
    ["header", "widgets"],
    ["menu", "bookmarks"],
    ["hosts", "home"],
  ])
    expect(upFrom({ page }, data)).toEqual({ page: list });
  expect(upFrom({ page: "bookmarks", sorting: true }, data)).toEqual({ page: "bookmarks" });
});

it("ends at the bookmarks when only they were opened", () => {
  expect(upFrom({ page: "bookmarks", bookmarkOnly: true }, data)).toBeNull();
  expect(depthOf({ page: "bookmark", bookmarkOnly: true, entry: { name: "A", path: [0, 1] } }, data)).toBe(3);
});
