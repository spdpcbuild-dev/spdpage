// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "riot" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/riot/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the player", () => {
    const container = show({
      data: {
        player: { name: "Owner", online: null },
        numbers: { rank: "Gold II", winRate: 75, level: 9 },
        games: [
          { name: "Ahri", queue: "ARAM", result: "win", kills: 7, deaths: 2, assists: 9, last: "2026-12-25T10:00:00Z" },
        ],
        people: { list: [{ id: "1", name: "Mate", rank: "Silver I · 3 LP", game: null }], unknown: [] },
      },
    });
    expectBlockValue(container, "riot.rank", "Gold II");
    expectBlockValue(container, "riot.lp", "-");
    expectBlockValue(container, "riot.winRate", 75);
    for (const word of ["Ahri", "ARAM", "riot.win 7/2/9", "Silver I · 3 LP"])
      expect(container.textContent).toContain(word);
  });

  it("explains a refusal", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("riot.problem_key");
    expect(container.querySelector("a").getAttribute("href")).toBe(KEY_PAGE);
  });
});
