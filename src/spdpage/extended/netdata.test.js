import { expect, it } from "vitest";
import { chartKey, filteredCatalog, selectedHosts, selectedReadings, toggleSelection, visibleChoices } from "./netdata";
it("preserves independent host-specific charts and reading selections", () => {
  const host = "child";
  const key = chartKey(host, "disk.io.sda");
  expect(selectedHosts(undefined)).toEqual(["@local"]);
  expect(selectedHosts("[]")).toEqual([]);
  const values = {
    netdataHosts: JSON.stringify(["@local", host]),
    netdataReadings: JSON.stringify([key]),
    netdataCharts: JSON.stringify([key, chartKey("@local", "system.cpu")]),
  };
  expect(visibleChoices(values)).toEqual([
    { host: "@local", chart: "system.cpu", key: chartKey("@local", "system.cpu"), reading: false, history: true },
    { host, chart: "disk.io.sda", key, reading: true, history: true },
  ]);
  expect(selectedReadings(undefined, ["@local", host])).toHaveLength(4);
  expect(toggleSelection([key], key, false)).toBe("[]");
  expect(filteredCatalog([{ id: "disk.io", title: "Disk", dimensions: ["sda"] }], "sda")).toHaveLength(1);
});
