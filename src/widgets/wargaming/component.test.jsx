// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "wargaming" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/wargaming/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the player and the vehicles", () => {
    const container = show({
      data: {
        player: { name: "Owner", clan: "SPD", online: null },
        numbers: { battles: 1000, wins: 54, damage: 1500, rating: null },
        recent: false,
        games: [{ name: "Tank", battles: 300, winRate: 50, last: null }],
        people: null,
      },
    });
    expectBlockValue(container, "wargaming.battles", 1000);
    expectBlockValue(container, "wargaming.rating", "-");
    for (const word of ["Owner [SPD]", "Tank", "wargaming.most"]) expect(container.textContent).toContain(word);
  });

  it("shows dashes for a hidden profile", () => {
    const container = show({ data: { player: { name: "X", online: null }, numbers: null, games: [], people: null } });
    expectBlockValue(container, "wargaming.battles", "-");
  });

  it("explains a refused key", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("wargaming.problem_key");
    expect(container.querySelector("a").href).toBe(KEY_PAGE);
  });
});
