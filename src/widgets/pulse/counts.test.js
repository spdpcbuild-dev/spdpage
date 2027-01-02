import { expect, it } from "vitest";

import { pulseResourceCounts, pulseSummary } from "./counts";

it("returns only aggregate counts, never resource names or attention reasons", () => {
  expect(pulseSummary({ nodes: 0, vms: 2, containers: 5, attention: [{ name: "PRIVATE" }] })).toEqual({
    nodes: 0,
    vms: 2,
    containers: 5,
  });
  expect(pulseResourceCounts({ resources: [{ name: "PRIVATE", type: "node", status: "online" }] })).toEqual({
    nodes: "1 / 1",
    vms: 0,
    containers: 0,
  });
});
it("does not express partial active counts as if they were complete", () => {
  expect(
    pulseResourceCounts({ resources: [{ type: "node", status: "online" }], count: 5, stats: { byType: { node: 5 } } }),
  ).toEqual({ nodes: 5, vms: undefined, containers: undefined });
});
