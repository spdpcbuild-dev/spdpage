import { describe, expect, it } from "vitest";

import { temperatureRange, ticksOf } from "./charts";

describe("the scale of a chart", () => {
  it("has round numbers", () => {
    expect(ticksOf(0, 100)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(ticksOf(...temperatureRange([42, 58], 90))).toEqual([30, 40, 50, 60, 70]);
    expect(ticksOf(70, 95)).toEqual([70, 75, 80, 85, 90, 95]);
  });
});
