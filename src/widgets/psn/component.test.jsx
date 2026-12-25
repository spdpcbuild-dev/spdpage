// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const data = {
  player: {
    name: "Owner",
    avatar: null,
    plus: true,
    online: true,
    platform: "PS5",
    seen: null,
    game: { name: "Star Garden" },
  },
  trophies: { level: 312, progress: 40, platinum: 7, gold: 50, silver: 120, bronze: 600, total: 777 },
  games: [{ name: "Deep Rally", image: null, minutes: 750, last: null }],
  people: { online: 1, list: [{ name: "Bea", online: true, platform: "PS4", game: null }], unknown: ["Nobody"] },
  keyDays: 40,
};
const show = (answer, widget = {}) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "psn", ...widget } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/psn/component", () => {
  beforeEach(() => vi.clearAllMocks());

  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the player, people and games", () => {
    const container = show({ data });
    expectBlockValue(container, "psn.level", 312);
    expectBlockValue(container, "psn.trophies", 777);
    expect(container.textContent).toContain("Owner");
    expect(container.textContent).toContain("Bea");
    expect(container.textContent).toContain("psn.unknown");
    expect(container.textContent).toContain("Deep Rally");
    expect(container.querySelector(`a[href="${KEY_PAGE}"]`)).toBeNull();
  });

  it("shows chosen fields", () => {
    const container = show({ data }, { fields: ["friends", "gold"] });
    expect(container.querySelectorAll(".service-block")).toHaveLength(2);
    expectBlockValue(container, "psn.friends", 1);
  });

  it("copes with a private account", () => {
    const container = show({
      data: { player: { name: "X", plus: null }, trophies: null, games: [], people: null, keyDays: 40 },
    });
    expectBlockValue(container, "psn.level", "-");
    expectBlockValue(container, "psn.plus", "-");
  });

  it("reminds of the key before and after its end", () => {
    expect(show({ data: { ...data, keyDays: 3 } }).textContent).toContain("psn.keyEnds");
    const ended = show({ data: { problem: "key" } });
    expect(ended.textContent).toContain("psn.problem_key");
    expect(ended.querySelector("a").href).toBe(KEY_PAGE);
    expect(show({ data: { problem: "down" } }).textContent).toContain("psn.problem_down");
  });
});
