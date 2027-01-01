// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageContext } from "spdpage/text";

import { renderWithProviders } from "test-utils/render-with-providers";
import { expectBlockValue } from "test-utils/widget-assertions";

const { useWidgetAPI, useNetdata } = vi.hoisted(() => ({ useWidgetAPI: vi.fn(), useNetdata: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));
vi.mock("spdpage/extended/netdata-client", () => ({ useNetdata }));

import Component from "./component";

describe("widgets/netdata/component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useNetdata.mockReturnValue({ data: { cpu: 25, ram: 50 } });
  });

  it("renders placeholders while loading", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: undefined });

    const { container } = renderWithProviders(<Component service={{ widget: { type: "netdata" } }} />, {
      settings: { hideErrors: false },
    });

    expect(container.querySelectorAll(".service-block")).toHaveLength(6);
    expect(screen.getByText("netdata.warnings")).toBeInTheDocument();
    expect(screen.getByText("netdata.criticals")).toBeInTheDocument();
  });

  it("renders error UI when endpoint errors", () => {
    useWidgetAPI.mockReturnValue({ data: undefined, error: { message: "nope" } });

    renderWithProviders(<Component service={{ widget: { type: "netdata" } }} />, { settings: { hideErrors: false } });

    expect(screen.getAllByText(/widget\.api_error/i).length).toBeGreaterThan(0);
    expect(screen.getByText("nope")).toBeInTheDocument();
  });

  it("renders warning and critical alarm counts", () => {
    useWidgetAPI.mockReturnValue({
      data: { alarms: { warning: 3, critical: 1 } },
      error: undefined,
    });

    const { container } = renderWithProviders(<Component service={{ widget: { type: "netdata" } }} />, {
      settings: { hideErrors: false },
    });

    expectBlockValue(container, "netdata.warnings", 3);
    expectBlockValue(container, "netdata.criticals", 1);
  });
});

it("shows independent compact RX/TX squares with the chosen shared display unit", () => {
  useWidgetAPI.mockReturnValue({ data: { alarms: { warning: 2, critical: 1 } }, error: undefined });
  useNetdata.mockReturnValue({ data: { rx: 8_000_000, tx: 16_000_000, cpu: 20, ram: 50 } });
  const { container } = renderWithProviders(
    <LanguageContext.Provider value="pl">
      <Component service={{ widget: { type: "netdata", netdataTrafficUnit: "MB/s" } }} />
    </LanguageContext.Provider>,
    { settings: { hideErrors: false } },
  );
  expect(screen.getByText("1 MB/s")).toBeInTheDocument();
  expect(screen.getByText("2 MB/s")).toBeInTheDocument();
  expect(screen.getByText("netdata.rx")).toBeInTheDocument();
  expect(screen.getByText("netdata.tx")).toBeInTheDocument();
  expect(container.querySelectorAll(".service-block")).toHaveLength(6);
  expect(useNetdata).toHaveBeenCalledWith(expect.objectContaining({ type: "netdata" }), "summary", {}, 5000);
});
