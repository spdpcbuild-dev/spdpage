// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

const summary = { hosts: 2, queued: 0, passed: 41, warning: 1, failed: 3, days: 7, schedules: 6, alarms: 2 };
const show = (widget = {}) =>
  renderWithProviders(<Component service={{ widget: { type: "hbm", ...widget } }} />, {
    settings: { hideErrors: false },
  }).container;

describe("widgets/hbm/component", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });
    expect(show().querySelectorAll(".service-block")).toHaveLength(4);
  });

  it("shows backups and alarms by default", () => {
    useWidgetAPI.mockReturnValue({ data: summary, error: undefined });
    const container = show();
    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    expectBlockValue(container, "hbm.passed", 41);
    expectBlockValue(container, "hbm.failed", 3);
    expectBlockValue(container, "hbm.alarms", 2);
  });

  it("shows chosen fields and copes with an older version", () => {
    useWidgetAPI.mockReturnValue({ data: { ...summary, queued: undefined }, error: undefined });
    const container = show({ fields: ["hosts", "queued"] });
    expect(container.querySelectorAll(".service-block")).toHaveLength(2);
    expectBlockValue(container, "hbm.hosts", 2);
    expectBlockValue(container, "hbm.queued", "-");
  });

  it("shows an error", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "nope" } });
    expect(show().textContent).toContain("nope");
  });
});
