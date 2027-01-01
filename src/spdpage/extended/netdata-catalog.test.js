import { expect, it } from "vitest";
import { catalogGroups, metricCategory, metricName } from "./netdata-catalog";

const metrics = [
  { id: "system.cpu", context: "system.cpu", title: "Total CPU utilization", units: "%", family: "cpu" },
  { id: "system.ram", context: "system.ram", title: "System RAM", units: "MiB", family: "ram" },
  { id: "disk.sda", context: "disk.io", title: "Disk I/O (sda)", family: "sda", units: "KiB/s" },
  { id: "disk.sdb", context: "disk.io", title: "Disk I/O (sdb)", family: "sdb", units: "KiB/s" },
  { id: "net.eth0", context: "net.net", title: "Network bandwidth", family: "eth0", units: "kilobits/s" },
  { id: "netdata.requests", title: "API requests", context: "netdata.requests" },
  { id: "custom.chart", title: "Custom collector readings", dimensions: ["voltage"] },
];

it("organises common contexts without losing unknown collectors or confusing Netdata with network", () => {
  expect(metrics.map(metricCategory)).toEqual([
    "cpu",
    "memory",
    "storage",
    "storage",
    "network",
    "monitoring",
    "other",
  ]);
  expect(catalogGroups(metrics, "pl").map((g) => g.items.length)).toEqual([1, 1, 2, 1, 1, 1]);
  expect(catalogGroups(metrics, "en", "", "storage")[0].items.map((m) => m.id)).toEqual(["disk.sda", "disk.sdb"]);
});
it("localises familiar labels distinctly per device and retains original search terms", () => {
  expect(metricName(metrics[0], "pl")).toBe("Wykorzystanie procesora");
  expect(metricName(metrics[2], "pl")).toBe("Prędkość odczytu i zapisu dysku — sda");
  expect(metricName(metrics[4], "en")).toBe("Network receive/transmit throughput — eth0");
  expect(metricName(metrics[6], "pl")).toBe("Custom collector readings");
  expect(catalogGroups(metrics, "pl", "odczytu")[0].items).toHaveLength(2);
  expect(catalogGroups(metrics, "pl", "disk.sdb")[0].items).toEqual([metrics[3]]);
  expect(catalogGroups(metrics, "pl", "voltage")[0].items).toEqual([metrics[6]]);
});
