// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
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
it("queries only local metrics, pages charts and ignores saved legacy host selections", () => {
  useNetdata.mockClear();
  const charts = ["a", "b", "c", "d", "e"].map((chart) => JSON.stringify(["child", chart]));
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails
        widget={{
          netdataHosts: '["child","absent"]',
          netdataReadings: JSON.stringify(charts),
          netdataCharts: JSON.stringify(charts),
        }}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  expect(screen.queryByText("Child")).not.toBeInTheDocument();
  expect(screen.getAllByRole("img", { name: "CPU" })).toHaveLength(4);
  expect(useNetdata.mock.calls.every((call) => call[1] === "series" && call[2].host === "@local")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Następna" }));
  expect(screen.getAllByRole("img", { name: "CPU" })).toHaveLength(1);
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

it("shows a missing local chart as unavailable without switching to legacy remote hosts", () => {
  useNetdata.mockImplementation((_w, mode, q) =>
    mode === "series" && q.chart === "system.cpu"
      ? { data: { problem: "unavailable" } }
      : { data: { id: q.chart, context: q.chart, units: "%", dimensions: ["user"], points: [[100, 10]] } },
  );
  useNetdata.mockClear();
  const values = {
    netdataHosts: '["pc"]',
    netdataReadings: '["system.cpu","system.ram"]',
    netdataCharts: '["system.cpu","system.ram"]',
  };
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails widget={values} />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText("Niedostępne")).toBeInTheDocument();
  expect(screen.queryAllByRole("img")).toHaveLength(1);
  expect(useNetdata.mock.calls.map((c) => [c[2].host, c[2].chart])).toEqual([
    ["@local", "system.cpu"],
    ["@local", "system.ram"],
  ]);
});
