// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "gog" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/gog/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(3);
  });

  it("shows the player", () => {
    const container = show({
      data: {
        player: { name: "Owner", online: null },
        numbers: { games: 33, played: 8, achievements: null },
        games: [{ name: "Quest", last: null, minutes: 90 }],
        people: null,
      },
    });
    expectBlockValue(container, "gog.games", 33);
    expectBlockValue(container, "gog.achievements", "-");
    for (const word of ["Owner", "gog.offline", "gog.hours"]) expect(container.textContent).toContain(word);
  });

  it("explains a refusal", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("gog.problem_key");
    expect(container.querySelector("a").getAttribute("href")).toBe(KEY_PAGE);
  });
});
