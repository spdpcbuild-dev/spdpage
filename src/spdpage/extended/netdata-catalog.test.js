import { expect, it } from "vitest";
import {
  catalogGroups,
  metricCategory,
  metricName,
  recommendedCatalog,
  trafficDimension,
  trafficMetrics,
  trafficValue,
} from "./netdata-catalog";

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

it("finds real network bandwidth by Polish RX/TX and unaccented multiword searches", () => {
  const network = [
    { id: "system.net", context: "system.net", title: "Physical Interfaces", units: "kilobits/s" },
    { id: "net.eth0", context: "net.net", family: "eth0", title: "Bandwidth" },
    { id: "net.speed", context: "net.speed", title: "Link rate" },
  ];
  expect(trafficMetrics(network, "pl").map(({ id }) => id)).toEqual(["system.net", "net.eth0"]);
  expect(catalogGroups(network, "pl", "predkosc ruch wychodzacy")[0].items).toHaveLength(2);
  expect(trafficValue(network[0], "sent", -12)).toBe(12);
  expect(trafficValue(network[2], "sent", -12)).toBe(-12);
});

it("translates known dimensions without renaming custom collector fields", () => {
  expect(trafficDimension(metrics[0], "user", "pl")).toBe("Procesy użytkownika");
  expect(trafficDimension(metrics[1], "used", "pl")).toBe("Zajęte");
  expect(trafficDimension(metrics.at(-1), "used", "pl")).toBe("used");
  expect(catalogGroups([{ ...metrics[1], dimensions: ["free"] }], "pl", "wolne").flatMap((g) => g.items)).toHaveLength(
    1,
  );
});

it("curates thousands of raw metrics, prioritizes physical interfaces and retains saved additions", () => {
  const unknown = Array.from({ length: 7500 }, (_, i) => ({ id: `custom.${i}`, context: `unknown.${i}` }));
  const virtual = Array.from({ length: 50 }, (_, i) => ({
    id: `net.veth${i}`,
    context: "net.net",
    family: `veth${i}`,
  }));
  const available = [...metrics, ...unknown, ...virtual, { id: "system.net", context: "system.net" }];
  const curated = recommendedCatalog(available, ["custom.7499"]);
  expect(curated.length).toBeLessThan(30);
  expect(curated.map((m) => m.id)).toEqual(expect.arrayContaining(["net.eth0", "system.net", "custom.7499"]));
  expect(curated.some((m) => m.id === "custom.0")).toBe(false);
});
