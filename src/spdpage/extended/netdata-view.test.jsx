// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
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
