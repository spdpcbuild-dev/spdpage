// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

const show = (answer, widget = {}) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "rustdesk", ...widget } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/rustdesk/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows computers with links", () => {
    const container = show({
      data: {
        numbers: { online: 1, offline: 1, devices: 2, relay: true },
        list: [
          { id: "123", name: "PC", online: true, seen: null },
          { id: "456", name: "456", online: false, seen: null },
        ],
      },
    });
    expectBlockValue(container, "rustdesk.online", 1);
    expectBlockValue(container, "rustdesk.relay", "rustdesk.works");
    expect(container.querySelector("a").getAttribute("href")).toBe("rustdesk://123");
    expect(container.textContent).toContain("rustdesk.isOffline");
  });

  it("explains a problem", () => {
    expect(show({ data: { problem: "down" } }).textContent).toContain("rustdesk.problem_down");
  });
});
