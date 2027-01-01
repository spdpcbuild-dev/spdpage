import { expect, it } from "vitest";
import {
  chartKey,
  compactNetdataFields,
  filteredCatalog,
  selectedCharts,
  selectedHosts,
  selectedReadings,
  toggleSelection,
  visibleChoices,
} from "./netdata";
it("unions legacy per-host charts into a shared template, preserving independent flags", () => {
  const values = {
    netdataHosts: JSON.stringify(["@local", "child", "new-host"]),
    netdataReadings: JSON.stringify([chartKey("child", "disk.io.sda"), chartKey("removed", "system.ram")]),
    netdataCharts: JSON.stringify([chartKey("child", "disk.io.sda"), chartKey("@local", "system.cpu")]),
  };
  expect(selectedHosts(undefined)).toEqual(["@local"]);
  expect(selectedHosts("[]")).toEqual([]);
  expect(selectedReadings(undefined)).toEqual(["system.cpu", "system.ram"]);
  expect(selectedReadings("[]")).toEqual([]);
  expect(selectedCharts(values.netdataCharts)).toEqual(["disk.io.sda", "system.cpu"]);
  expect(selectedReadings(values.netdataReadings)).toEqual(["disk.io.sda", "system.ram"]);
  expect(visibleChoices(values, "new-host")).toEqual([
    { host: "new-host", chart: "disk.io.sda", key: chartKey("new-host", "disk.io.sda"), reading: true, history: true },
    { host: "new-host", chart: "system.ram", key: chartKey("new-host", "system.ram"), reading: true, history: false },
    { host: "new-host", chart: "system.cpu", key: chartKey("new-host", "system.cpu"), reading: false, history: true },
  ]);
  expect(visibleChoices(values, "removed")).toEqual([]);
  expect(toggleSelection(["disk.io.sda"], "disk.io.sda", false)).toBe("[]");
  expect(filteredCatalog([{ id: "disk.io", title: "Disk", dimensions: ["sda"] }], "sda")).toHaveLength(1);
});

it("uses the same exact chart IDs for every host; flat choices are persisted without scoping", () => {
  const values = {
    netdataHosts: '["a","b"]',
    netdataReadings: '["system.net","disk.io.sda"]',
    netdataCharts: '["system.net"]',
  };
  expect(visibleChoices(values, "a").map(({ chart }) => chart)).toEqual(["system.net", "disk.io.sda"]);
  expect(visibleChoices(values, "b").map(({ chart }) => chart)).toEqual(["system.net", "disk.io.sda"]);
  expect(visibleChoices({ ...values, netdataHosts: '["a","b","c"]' }, "c").map(({ chart }) => chart)).toEqual([
    "system.net",
    "disk.io.sda",
  ]);
});
it("migrates only the exact old compact default to include RX/TX; subsequent explicit choices are preserved", () => {
  const old = ["warnings", "criticals", "cpu", "ram"];
  expect(compactNetdataFields(old)).toEqual([...old, "rx", "tx"]);
  expect(compactNetdataFields(old, "auto")).toEqual(old);
  expect(compactNetdataFields(["cpu"])).toEqual(["cpu"]);
  expect(compactNetdataFields([])).toEqual([]);
});
