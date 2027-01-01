import { expect, it } from "vitest";
import {
  appendPeanutSample,
  PEANUT_INTERVAL,
  PEANUT_LIMIT,
  peanutChartSelection,
  peanutChartSeries,
  peanutSample,
  selectedPeanutCharts,
} from "./peanut-charts";

it("starts without fabricated samples and keeps zero, ignores errors and missing fields", () => {
  expect(peanutSample({}, 0)).toBeNull();
  expect(peanutSample({ error: "down", "ups.load": 4 }, 0)).toBeNull();
  expect(
    peanutSample({ "ups.load": 0, "input.voltage": "", "output.voltage": false, "ups.realpower": null }, 0),
  ).toEqual({ at: 0, values: { "ups.load": 0 } });
  expect(selectedPeanutCharts(undefined)).toEqual([]);
  expect(peanutChartSelection(undefined, "input.voltage", true)).toBe("input.voltage");
  expect(peanutChartSelection("input.voltage", "input.voltage", false)).toBe("none");
});

it("bounds the actual live series and does not draw across outages", () => {
  let samples = [];
  for (let i = 0; i < PEANUT_LIMIT + 10; i += 1)
    samples = appendPeanutSample(samples, { "ups.load": i }, i * PEANUT_INTERVAL);
  expect(samples).toHaveLength(PEANUT_LIMIT);
  expect(samples[0].values["ups.load"]).toBe(10);
  expect(appendPeanutSample(samples, {}, Date.now())).toBe(samples);
  let sparse = [];
  sparse = appendPeanutSample(sparse, { "ups.load": 5 }, 0);
  sparse = appendPeanutSample(sparse, { "input.voltage": 230 }, PEANUT_INTERVAL);
  sparse = appendPeanutSample(sparse, { "ups.load": 4 }, PEANUT_INTERVAL * 2);
  sparse = appendPeanutSample(sparse, { "ups.load": 6 }, PEANUT_INTERVAL * 2.5);
  sparse = appendPeanutSample(sparse, { "ups.load": 7 }, PEANUT_INTERVAL * 10);
  const series = peanutChartSeries(sparse, "ups.load");
  expect(series.points).toHaveLength(4);
  expect(series.path.match(/M/g)).toHaveLength(3);
  expect(series.value).toBe(7);
  expect(peanutChartSeries(sparse, "output.voltage")).toBeNull();
});
