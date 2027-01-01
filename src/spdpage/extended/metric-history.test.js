import { describe, expect, it } from "vitest";

import { extendedTypes, hasExtended } from "./kinds";
import {
  appendMetric,
  hasMetricHistory,
  HISTORY_LIMIT,
  metricFields,
  metricSeries,
  metricValue,
  selectedMetrics,
  selectMetric,
} from "./metric-history";

describe("audited metric chart selection", () => {
  it("only enables listed, separately reviewed widgets, leaving existing extended widgets alone", () => {
    expect(Object.keys(metricFields)).toHaveLength(82);
    expect(Object.values(metricFields).reduce((sum, fields) => sum + Object.keys(fields).length, 0)).toBe(300);
    for (const type of Object.keys(metricFields)) {
      expect(hasExtended(type)).toBe(true);
      if (!["truenas", "paperlessngx", "changedetectionio", "miniflux"].includes(type))
        expect(extendedTypes).not.toContain(type);
    }
    for (const type of [
      "customapi",
      "steam",
      "battlenet",
      "netdata",
      "peanut",
      "kubernetes",
      "cloudflared",
      "constructor",
    ]) {
      expect(hasMetricHistory(type)).toBe(false);
    }
    expect(selectedMetrics("customapi", "docker.cpu")).toEqual([]);
  });

  it("has two useful defaults, validates options and lets users turn all charts off", () => {
    expect(selectedMetrics("docker")).toEqual(["docker.cpu", "docker.mem"]);
    expect(selectedMetrics("docker", "docker.cpu,foo,docker.cpu,docker.tx")).toEqual(["docker.cpu", "docker.tx"]);
    expect(selectMetric("docker", "docker.cpu", "docker.cpu", false)).toBe("none");
    expect(selectedMetrics("docker", "none")).toEqual([]);
    expect(selectMetric("docker", "none", "docker.rx", true)).toBe("docker.rx");
  });
});

describe("observed metric history", () => {
  it("accepts finite typed numbers only and never coerces formatted strings or missing raw readings", () => {
    expect(metricValue("30 %", 30)).toBe(30);
    expect(metricValue(0)).toBe(0);
    expect(metricValue("1,2 kB/s", 1200, null)).toBeNull();
    expect(metricValue("100", undefined, -20)).toBe(-20);
    for (const value of ["0", "120.0", "1,23", null, Infinity, NaN, true, [], {}]) {
      expect(metricValue(value)).toBeNull();
      expect(metricValue(99, value)).toBeNull();
    }
  });

  it("retains observed changes only, bounds memory and cuts the sparkline at gaps", () => {
    const id = "docker.cpu";
    let history = {};
    expect(appendMetric(history, id, null, 0)).toBe(history);
    history = appendMetric(history, id, 0, 100);
    expect(appendMetric(history, id, 0, 200)).toBe(history);
    history = appendMetric(history, id, 50, 300);
    history = appendMetric(history, id, null, 400);
    expect(metricSeries(history[id]).value).toBeNull();
    history = appendMetric(history, id, 25, 500);
    const series = metricSeries(history[id]);
    expect(series.points).toHaveLength(3);
    expect(series.path.match(/M/g)).toHaveLength(2);
    expect(series.path.match(/L/g)).toHaveLength(1);
    expect(series).toMatchObject({ min: 0, max: 50, first: 100, last: 500, value: 25 });
    for (let value = 100; value < 300; value += 1) history = appendMetric(history, id, value, value * 100);
    expect(history[id]).toHaveLength(HISTORY_LIMIT);
    expect(history[id].at(-1).value).toBe(299);
  });

  it("plots one true reading and handles extreme finite samples without an invalid SVG", () => {
    expect(metricSeries([{ at: 1, value: 10 }]).path).toBe("M4.00 40.00");
    expect(
      metricSeries([
        { at: 0, value: -1e308 },
        { at: 1, value: 1e308 },
      ]).path,
    ).not.toMatch(/NaN|Infinity/);
    expect(metricSeries([{ at: 0, value: null }])).toBeNull();
  });
});

it("limits actual change observations to the global time range and retains unavailable gaps", () => {
  const id = "argocd.apps";
  const policy = { seconds: 60, sample: 1000 };
  let history = appendMetric({}, id, 1, 0, policy);
  history = appendMetric(history, id, 2, 500, policy);
  expect(history[id]).toEqual([{ at: 500, value: 2 }]);
  history = appendMetric(history, id, null, 600, policy);
  history = appendMetric(history, id, 3, 700, policy);
  expect(history[id].map(({ value }) => value)).toEqual([2, null, 3]);
  history = appendMetric(history, id, 4, 61_000, policy);
  expect(history[id]).toEqual([{ at: 61_000, value: 4 }]);
});
