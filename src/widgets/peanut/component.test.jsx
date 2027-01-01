// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "test-utils/render-with-providers";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

import Component from "./component";

describe("widgets/peanut/component", () => {
  beforeEach(() => vi.clearAllMocks());
  const render = (fields) =>
    renderWithProviders(<Component service={{ widget: { type: "peanut", fields } }} />, {
      settings: { hideErrors: false },
    });

  it("uses the four requested compact defaults", () => {
    useWidgetAPI.mockReturnValue({ data: undefined });
    const { container } = render();
    expect(container.querySelectorAll(".service-block")).toHaveLength(4);
    for (const id of ["input_voltage", "output_voltage", "ups_load", "ups_realpower"])
      expect(screen.getByText(`peanut.${id}`)).toBeInTheDocument();
    expect(screen.queryByText("peanut.battery_charge")).toBeNull();
  });

  it("shows actual power, not VA, and does not fabricate unavailable readings", () => {
    useWidgetAPI.mockReturnValue({
      data: { "input.voltage": 230.1, "output.voltage": 0, "ups.load": "12", "ups.power": 42 },
    });
    render();
    for (const value of ["230.1 V", "0 V", "12 %"]) expect(screen.getByText(value)).toBeInTheDocument();
    expect(screen.queryByText("peanut.ups_realpower")).toBeNull();
  });

  it("preserves explicit older selections, including v1 underscore keys", () => {
    const data = { battery_charge: "55", "ups.load": 12, ups_status: "OL", "ups.realpower": 34 };
    useWidgetAPI.mockReturnValue({ data });
    render(["battery_charge", "ups_load", "ups_status"]);
    expect(screen.getByText("55 %")).toBeInTheDocument();
    expect(screen.getByText("12 %")).toBeInTheDocument();
    expect(screen.getByText("peanut.online")).toBeInTheDocument();
    expect(screen.queryByText("34 W")).toBeNull();
    expect(data).toEqual({ battery_charge: "55", "ups.load": 12, ups_status: "OL", "ups.realpower": 34 });
  });

  it("omits unavailable metrics instead of converting them to zero", () => {
    useWidgetAPI.mockReturnValue({
      data: { "device.model": "Example", "ups.status": 0, "input.voltage": "", "output.voltage": null },
    });
    const { container } = render();
    expect(container.querySelectorAll(".service-block")).toHaveLength(0);
  });

  it("preserves an explicitly empty field selection", () => {
    useWidgetAPI.mockReturnValue({ data: { "input.voltage": 230, "ups.load": 4 } });
    const { container } = render([]);
    expect(container.querySelectorAll(".service-block")).toHaveLength(0);
  });
});
