// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component, { KEY_PAGE } from "./component";

const show = (answer) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "xbox" } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/xbox/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows the player", () => {
    const container = show({
      data: {
        player: { name: "Owner", online: true },
        numbers: { score: 3300, games: null },
        games: [{ name: "Racer", last: null, minutes: 125 }],
        people: null,
      },
    });
    expectBlockValue(container, "xbox.score", 3300);
    expectBlockValue(container, "xbox.games", "-");
    for (const word of ["Owner", "Racer", "xbox.online", "xbox.hours"]) expect(container.textContent).toContain(word);
  });

  it("explains a refusal", () => {
    const container = show({ data: { problem: "key" } });
    expect(container.textContent).toContain("xbox.problem_key");
    expect(container.querySelector("a").getAttribute("href")).toBe(KEY_PAGE);
  });
});
