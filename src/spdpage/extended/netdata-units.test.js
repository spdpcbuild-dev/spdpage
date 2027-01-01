import { expect, it } from "vitest";

import { trafficBitsScale, trafficDisplayUnit, trafficDisplayValue, trafficUnit } from "./netdata-units";

it("converts source rate units safely and supports both bit and byte display units", () => {
  expect(trafficBitsScale("kilobits/s")).toBe(1000);
  expect(trafficBitsScale("KiB/s")).toBe(8192);
  expect(trafficBitsScale("bytes")).toBeNull();
  expect(trafficBitsScale("__proto__")).toBeNull();
  expect(trafficUnit("nonsense")).toBe("auto");
  expect(trafficDisplayUnit("auto", 2500000)).toBe("Mbit/s");
  expect(trafficDisplayValue(8_000_000, "MB/s")).toBe(1);
  expect(trafficDisplayValue(8_000_000, "Mbit/s")).toBe(8);
  expect(trafficDisplayValue(0, "kbit/s")).toBe(0);
  expect(trafficDisplayValue(null, "kbit/s")).toBeNull();
});
