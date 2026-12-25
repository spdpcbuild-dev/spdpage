// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "nintendo" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/nintendo/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(3);
  });

  it("shows the player", () => {
    const container = show({
      data: {
        player: { name: "Owner", online: true, game: { name: "Kart" } },
        numbers: { played: 605, first: null, since: null },
        games: [],
        people: null,
      },
    });
    expectBlockValue(container, "nintendo.played", "nintendo.hours");
    expectBlockValue(container, "nintendo.first", "-");
    for (const word of ["nintendo.plays"]) expect(container.textContent).toContain(word);
  });

  it("explains a refusal", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("nintendo.problem_key");
    expect(container.querySelector("a").getAttribute("href")).toBe(KEY_PAGE);
  });
});
