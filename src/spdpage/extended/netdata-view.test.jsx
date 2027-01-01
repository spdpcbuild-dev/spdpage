// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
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
it("shows hosts including offline, groups chosen charts by host and queries only four on current page", () => {
  const charts = ["@local", "child"].flatMap((host) => ["a", "b", "c"].map((chart) => JSON.stringify([host, chart])));
  render(
    <LanguageContext.Provider value="pl">
      <NetdataDetails
        widget={{
          netdataHosts: JSON.stringify(["@local", "child"]),
          netdataReadings: JSON.stringify(charts),
          netdataCharts: JSON.stringify(charts),
        }}
      />
    </LanguageContext.Provider>,
  );
  expect(screen.getAllByText("Offline", { exact: false }).length).toBeGreaterThan(0);
  expect(screen.getAllByRole("img", { name: "CPU" })).toHaveLength(4);
  expect(useNetdata.mock.calls.filter((call) => call[1] === "series")).toHaveLength(4);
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
  expect(screen.getByText("11 kilobits/s")).toBeInTheDocument();
  expect(screen.getByText("22 kilobits/s")).toBeInTheDocument();
  expect(screen.queryByText("-22 kilobits/s")).toBeNull();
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
