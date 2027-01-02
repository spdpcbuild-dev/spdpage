// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { LanguageContext } from "../text";
import PeanutDetails from "./peanut-view";

const { useWidgetAPI } = vi.hoisted(() => ({ useWidgetAPI: vi.fn() }));
vi.mock("utils/proxy/use-widget-api", () => ({ default: useWidgetAPI }));

it("shows selected, reported values grouped in Polish without duplicated compact data", () => {
  useWidgetAPI.mockReturnValue({
    data: {
      "input.voltage": 230,
      "battery.runtime": 180,
      "battery.voltage": 12.5,
      "battery.temperature": null,
      "ups.model": "Example",
    },
  });
  render(
    <LanguageContext.Provider value="pl">
      <PeanutDetails
        widget={{
          type: "peanut",
          peanutDetails: "input.voltage,battery.runtime,battery.voltage,battery.temperature,device.model",
        }}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Szczegóły UPS")).toBeInTheDocument();
  expect(screen.getByText("Szacowany czas pracy")).toBeInTheDocument();
  expect(screen.getByText("12,5 V")).toBeInTheDocument();
  expect(screen.getByText("Example")).toBeInTheDocument();
  expect(screen.queryByText("Napięcie wejściowe")).toBeNull();
  expect(screen.queryByText("Temperatura baterii")).toBeNull();
});

it("shows real live points only after successful responses and keeps chart switches independent", () => {
  useWidgetAPI.mockReturnValue({ data: { "ups.load": 10 } });
  render(<PeanutDetails widget={{ type: "peanut", peanutDetails: "none", peanutCharts: "ups.load" }} />);
  expect(screen.getByText("Waiting for readings")).toBeInTheDocument();
  const [, endpoint, query, options] = useWidgetAPI.mock.calls.at(-1);
  // the args order is widget, endpoint, query, options
  expect(endpoint).toBe("devices");
  expect(query.refreshInterval).toBe(30_000);
  act(() => options.onSuccess({ "ups.load": 0 }));
  expect(screen.getByText("0 %")).toBeInTheDocument();
  expect(screen.getAllByRole("img")).toHaveLength(1);
  expect(screen.queryByText("Input voltage")).toBeNull();
});

it("follows the shared live chart refresh setting", () => {
  useWidgetAPI.mockReturnValue({ data: { "ups.load": 10 } });
  render(
    <AppearanceContext.Provider value={{ appearance: { hostCharts: "live", hostsEvery: 4 } }}>
      <PeanutDetails widget={{ type: "peanut", peanutDetails: "none", peanutCharts: "ups.load" }} />
    </AppearanceContext.Provider>,
  );
  expect(useWidgetAPI.mock.calls.at(-1)[2].refreshInterval).toBe(4000);
  expect(useWidgetAPI.mock.calls.at(-1)[2].chartMode).toBe("live");
  expect(useWidgetAPI.mock.calls.at(-1)[3].dedupingInterval).toBe(0);
});
