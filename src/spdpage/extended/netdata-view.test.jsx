// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AppearanceContext } from "../context";
import { LanguageContext } from "../text";
import NetdataDetails, { historyPath } from "./netdata-view";
const { useNetdata } = vi.hoisted(() => ({ useNetdata: vi.fn() }));
vi.mock("./netdata-client", () => ({ useNetdata }));
useNetdata.mockImplementation((w, mode) => ({
  data:
    mode === "hosts"
      ? [
          { id: "@local", name: "Parent", state: "online" },
          { id: "child", name: "Child", state: "offline" },
        ]
      : {
          title: "CPU",
          units: "%",
          dimensions: ["user"],
          points: [
            [100, 10],
            [110, 20],
          ],
        },
}));
it("queries only the active host and current page; offline and absent host values are unavailable", () => {
  useNetdata.mockClear();
  const charts = ["@local", "child"].flatMap((host) =>
    ["a", "b", "c", "d", "e"].map((chart) => JSON.stringify([host, chart])),
  );
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails
        widget={{
          netdataHosts: JSON.stringify(["@local", "child", "absent"]),
          netdataReadings: JSON.stringify(charts),
          netdataCharts: JSON.stringify(charts),
        }}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.getByRole("tab", { name: "Parent Online" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getAllByRole("img", { name: "CPU" })).toHaveLength(4);
  expect(useNetdata.mock.calls.filter((call) => call[1] === "series").every((call) => call[2].host === "@local")).toBe(
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Następna" }));
  expect(screen.getAllByRole("img", { name: "CPU" })).toHaveLength(1);
  useNetdata.mockClear();
  fireEvent.click(screen.getByRole("tab", { name: "Child Offline" }));
  expect(screen.getByRole("tab", { name: "Child Offline" })).toHaveAttribute("aria-selected", "true");
  expect(screen.queryAllByRole("img")).toHaveLength(0);
  expect(within(screen.getByRole("tabpanel")).getAllByText("Niedostępne")).toHaveLength(5);
  expect(useNetdata.mock.calls.filter((call) => call[1] === "series")).toHaveLength(0);
  fireEvent.keyDown(screen.getByRole("tab", { name: "Child Offline" }), { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "absent Nieznany" })).toHaveAttribute("aria-selected", "true");
  expect(screen.queryAllByRole("img")).toHaveLength(0);
});
it("draws actual sample positions and breaks on missing data", () => {
  expect(
    historyPath(
      [
        [0, 1],
        [10, null],
        [20, 3],
      ],
      0,
      [1, 3],
    ),
  ).toMatch(/^M.*M/);
});

it("labels real incoming/outgoing bandwidth and displays outbound as a positive magnitude", () => {
  useNetdata.mockImplementation((_widget, mode) => ({
    data:
      mode === "hosts"
        ? [{ id: "@local", name: "Host", state: "online" }]
        : {
            id: "system.net",
            context: "system.net",
            title: "Traffic",
            units: "kilobits/s",
            dimensions: ["received", "sent"],
            points: [[100, 11, -22]],
            latest: { received: 11, sent: -22 },
          },
  }));
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails widget={{ netdataReadings: JSON.stringify([JSON.stringify(["@local", "system.net"])]) }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Ruch przychodzący (RX)")).toBeInTheDocument();
  expect(screen.getByText("Ruch wychodzący (TX)")).toBeInTheDocument();
  expect(screen.getByText("11 kbit/s")).toBeInTheDocument();
  expect(screen.getByText("22 kbit/s")).toBeInTheDocument();
  expect(screen.queryByText("-22 kbit/s")).toBeNull();
});

it("uses the global chart range and refresh, ignoring legacy per-widget period", () => {
  render(
    <AppearanceContext.Provider value={{ appearance: { hostCharts: "live", hostsEvery: 4 } }}>
      <NetdataDetails
        widget={{ netdataPeriod: 86400, netdataCharts: JSON.stringify([JSON.stringify(["@local", "system.net"])]) }}
      />
    </AppearanceContext.Provider>,
  );
  const call = useNetdata.mock.calls.filter((args) => args[1] === "series").at(-1);
  expect(call[2].period).toBe("240");
  expect(call[3]).toBe(4000);
});

it("uses the chosen byte unit for current readings and historical axes", () => {
  useNetdata.mockImplementation((_widget, mode) => ({
    data:
      mode === "hosts"
        ? [{ id: "@local", name: "Host", state: "online" }]
        : {
            id: "system.net",
            context: "system.net",
            units: "kilobits/s",
            dimensions: ["received", "sent"],
            points: [
              [100, 8000, -16000],
              [200, 4000, -8000],
            ],
            latest: { received: 8000, sent: -16000 },
          },
  }));
  const key = JSON.stringify([JSON.stringify(["@local", "system.net"])]);
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails widget={{ netdataTrafficUnit: "MB/s", netdataReadings: key, netdataCharts: key }} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("1 MB/s")).toBeInTheDocument();
  expect(screen.getByText("2 MB/s")).toBeInTheDocument();
  expect(screen.getByText("0,5 – 2 MB/s")).toBeInTheDocument();
});

it("switches online hosts, loads only the same shared metrics for the selected host, and shows missing chart", () => {
  useNetdata.mockImplementation((_w, mode, q) =>
    mode === "hosts"
      ? {
          data: [
            { id: "@local", name: "Parent", state: "online" },
            { id: "pc", name: "PC", state: "online" },
          ],
        }
      : q.host === "pc" && q.chart === "system.cpu"
        ? { data: { problem: "unavailable" } }
        : { data: { id: q.chart, context: q.chart, units: "%", dimensions: ["user"], points: [[100, 10]] } },
  );
  const values = {
    netdataHosts: '["@local","pc"]',
    netdataReadings: '["system.cpu","system.ram"]',
    netdataCharts: '["system.cpu","system.ram"]',
  };
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails widget={values} />
    </LanguageContext.Provider>,
  );
  useNetdata.mockClear();
  fireEvent.click(screen.getByRole("tab", { name: "PC Online" }));
  expect(screen.getByRole("tab", { name: "PC Online" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByText("Niedostępne")).toBeInTheDocument();
  expect(screen.queryAllByRole("img")).toHaveLength(1);
  const calls = useNetdata.mock.calls.filter((c) => c[1] === "series");
  expect(calls.map((c) => [c[2].host, c[2].chart])).toEqual([
    ["pc", "system.cpu"],
    ["pc", "system.ram"],
  ]);
});
