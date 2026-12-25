// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

const show = (answer, widget = {}) => {
  useWidgetAPI.mockReturnValue(answer);
  return renderWithProviders(<Component service={{ widget: { type: "dozzle", ...widget } }} />, {
    settings: { hideErrors: false },
  }).container;
};

describe("widgets/dozzle/component", () => {
  it("waits for data", () => {
    expect(show({}).querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows numbers and lists", () => {
    const data = {
      numbers: { running: 2, stopped: 1, unhealthy: 0, updates: null, total: 3 },
      several: true,
      troubled: [{ id: "c", name: "old", host: "h2", reason: "stopped", since: null }],
      updates: [{ id: "a", name: "web", image: "ghcr.io/x/web:1", host: "h1", from: "1", to: "2" }],
      busy: [{ id: "b", name: "db", host: "h1", cpu: 40, memory: null }],
    };
    const container = show({ data });
    expectBlockValue(container, "dozzle.running", 2);
    expectBlockValue(container, "dozzle.updates", "-");
    for (const word of ["old", "h2", "web:1", "1 → 2", "db"]) expect(container.textContent).toContain(word);
    expect(show({ data }, { list: "attention" }).textContent).not.toContain("db");
    expect(show({ data }, { list: "none" }).textContent).not.toContain("old");
  });

  it("explains a problem", () => {
    expect(show({ data: { problem: "down" } }).textContent).toContain("dozzle.problem_down");
  });
});
