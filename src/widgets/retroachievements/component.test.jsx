// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "retroachievements" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/retroachievements/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the player", () => {
    const container = show({
      data: {
        player: { name: "Owner", online: null },
        numbers: { points: 500, rank: null },
        games: [{ name: "Quest", system: "SNES", last: null, detail: "12/40" }],
        people: null,
      },
    });
    expectBlockValue(container, "retroachievements.points", 500);
    expectBlockValue(container, "retroachievements.rank", "-");
    for (const word of ["Quest", "SNES", "12/40"]) expect(container.textContent).toContain(word);
  });

  it("explains a refusal", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("retroachievements.problem_key");
    expect(container.querySelector("a").getAttribute("href")).toBe(KEY_PAGE);
  });
});
