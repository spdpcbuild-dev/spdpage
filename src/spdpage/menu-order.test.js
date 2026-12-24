import { describe, expect, it } from "vitest";

import { normalizeAppearance } from "./defaults";
import { menuGroups, normalizeMenuOrder } from "./menu-order";

const groups = [
  { name: "A", bookmarks: [{ name: "1" }, { name: "2" }, { name: "3" }] },
  { name: "B", bookmarks: [{ name: "x" }] },
  { name: "C", bookmarks: [] },
];
const seen = (order) =>
  menuGroups(groups, order).map((group) => group.name + group.bookmarks.map(({ name }) => name).join(""));

describe("order of the bookmarks menu", () => {
  it("follows its own order and puts what is new at the end", () => {
    expect(seen(null)).toEqual(["A123", "Bx", "C"]);
    expect(seen({ groups: ["C", "A"], links: { A: ["3", "gone", "1"] } })).toEqual(["C", "A312", "Bx"]);
  });

  it("drops what is not an order", () => {
    expect(normalizeMenuOrder("x")).toBeNull();
    expect(normalizeMenuOrder({ groups: [], links: { A: [] } })).toBeNull();
    expect(normalizeAppearance({ menuOrder: { groups: ["B", 5], links: { A: ["2"], B: 1 } } }).menuOrder).toEqual({
      groups: ["B"],
      links: { A: ["2"] },
    });
  });
});
