import { describe, expect, it } from "vitest";

import { downloadPercent, inOrder } from "./index";

describe("order of downloads", () => {
  const list = [
    { name: "slow", state: "downloading", dlspeed: 5, progress: 0.9 },
    { name: "waits", state: "stoppedDL", dlspeed: 0, progress: 0.95 },
    { name: "fast", state: "downloading", dlspeed: 50, progress: 0.1 },
    { name: "stalled", state: "stalledDL", dlspeed: 0, progress: 0.2 },
    { name: "ready", state: "stalledUP", dlspeed: 0, progress: 1 },
  ];
  const names = (by) => inOrder(list, by).map(({ name }) => name);

  it("puts the fastest first and those that wait last", () => {
    expect(names()).toEqual(["fast", "slow", "stalled", "waits"]);
    expect(names("speed")).toEqual(names());
  });

  it("puts the most complete first", () => {
    expect(names("progress")).toEqual(["waits", "slow", "stalled", "fast"]);
  });
});

it("does not undercount exact whole percentages from binary fractions", () => {
  expect(downloadPercent(0.58)).toBe(58);
  expect(downloadPercent(0.589)).toBe(58);
  expect(downloadPercent(1)).toBe(100);
  expect(downloadPercent(null)).toBeNull();
});
