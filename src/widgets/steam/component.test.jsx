// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer, widget = {}) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "steam", ...widget } }} />, {
    settings: { hideErrors: false },
  }).container;
};
const data = {
  player: { name: "Owner", online: true, game: { name: "Star Garden" } },
  level: { level: 12, progress: 50 },
  library: { games: 300, minutes: 6000, recentMinutes: 45 },
  games: [{ name: "Deep Rally", minutes: 60, last: null }],
  people: { online: 1, list: [{ id: "1", name: "Ada", online: true, game: null }], unknown: [] },
};

describe("widgets/steam/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the player, people and games", () => {
    const container = show({ data });
    expectBlockValue(container, "steam.level", 12);
    expectBlockValue(container, "steam.games", 300);
    for (const word of ["Owner", "Ada", "Deep Rally", "steam.recent"]) expect(container.textContent).toContain(word);
  });

  it("shows dashes for a private profile", () => {
    const container = show({ data: { player: { name: "X" }, level: null, library: null, games: [], people: null } });
    expectBlockValue(container, "steam.games", "-");
    expectBlockValue(container, "steam.played", "-");
  });

  it("explains a refused key", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("steam.problem_key");
    expect(container.querySelector("a").href).toBe(KEY_PAGE);
  });
});
