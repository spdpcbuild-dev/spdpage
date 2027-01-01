import { expect, it } from "vitest";
import { chartPolicy } from "./chart-policy";
import { netdataPeriod } from "./extended/netdata";

it("shares the existing host chart mode and cadence without separate settings", () => {
  expect(chartPolicy({ hostCharts: "live", hostsEvery: 1 })).toEqual({
    mode: "live",
    seconds: 60,
    refresh: 1000,
    sample: 1000,
  });
  expect(chartPolicy({ hostCharts: "live", hostsEvery: 10 }).seconds).toBe(600);
  expect(chartPolicy({ hostCharts: "live", hostsEvery: 0 }).refresh).toBe(2000);
  expect(chartPolicy({ hostCharts: "day", hostsEvery: 5 })).toEqual({
    mode: "day",
    seconds: 86400,
    refresh: 5000,
    sample: 60000,
  });
  expect(chartPolicy({ hostCharts: "day", hostsEvery: -1 }).refresh).toBe(60000);
  for (let i = 1; i <= 10; i += 1)
    expect(netdataPeriod(chartPolicy({ hostCharts: "live", hostsEvery: i }).seconds)).toBe(i * 60);
});
