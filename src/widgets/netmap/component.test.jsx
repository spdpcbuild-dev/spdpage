// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

const summary = {
  total: 34,
  online: 29,
  offline: 3,
  unknown: 0,
  paused: 2,
  healthy: 30,
  unhealthy: 2,
  avg_rtt_ms: 1.8,
};
const show = (widget = {}) =>
  renderWithProviders(<Component service={{ widget: { type: "netmap", ...widget } }} />, {
    settings: { hideErrors: false },
  }).container;

describe("widgets/netmap/component", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    expect(show().querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows devices by default", () => {
    useWidgetAPI.mockReturnValue({ data: summary, error: undefined });
    const container = show();
    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expectBlockValue(container, "netmap.total", 34);
    expectBlockValue(container, "netmap.online", 29);
    expectBlockValue(container, "netmap.offline", 3);
    expectBlockValue(container, "netmap.latency", 1.8);
  });

  it("shows chosen fields and copes without measurements", () => {
    useWidgetAPI.mockReturnValue({ data: { ...summary, avg_rtt_ms: null }, error: undefined });
    const container = show({ fields: ["unhealthy", "paused", "latency"] });
    expect(container.querySelectorAll(".service-block")).toHaveLength(3);
    expectBlockValue(container, "netmap.paused", 2);
    expectBlockValue(container, "netmap.latency", "-");
  });

  it("shows an error", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "nope" } });
    expect(show().textContent).toContain("nope");
  });
});
