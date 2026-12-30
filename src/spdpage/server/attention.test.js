import { beforeEach, expect, it, vi } from "vitest";

vi.mock("spdpage/server/alerts", async () => {
  const { conditions } = await vi.importActual("spdpage/server/alerts");
  return { conditions, readAlerts: () => ({ thresholds: { cpu: 90, ram: 90 } }) };
});
vi.mock("utils/logger", () => ({ default: () => ({ error: vi.fn(), info: vi.fn(), debug: vi.fn() }) }));

import { watchHosts, withProblems } from "./attention";

const MINUTE = 60_000;
const host = (more) => ({ name: "A", online: true, warnTemperature: 80, warnDisk: 85, disks: [], ...more });
beforeEach(() => {
  delete globalThis.__spdpage;
});

it("tells since when each problem of a host lasts", () => {
  expect(withProblems([host()])[0].problems).toBeUndefined();
  watchHosts([host({ cpu: 95 })], 0);
  const now = host({
    cpu: 96,
    disks: [{ name: "Films", path: "/f", used: 93, total: 100 }],
    smart: { drives: [{ name: "sda", level: "fail" }] },
  });
  watchHosts([now, host({ name: "B", online: false })], 10 * MINUTE);
  const [a, b] = withProblems([now, host({ name: "B", online: false })], 12 * MINUTE);
  expect(a.problems).toEqual([
    { event: "cpu", value: 96, minutes: 12 },
    { event: "disk", disk: "Films", value: 93, minutes: 2 },
    { event: "smart", failing: true, disk: "sda", minutes: 2 },
  ]);
  expect(b.problems).toEqual([{ event: "offline", minutes: 2 }]);
  watchHosts([host({ cpu: 5 })], 13 * MINUTE);
  expect(withProblems([host()], 13 * MINUTE)[0].problems).toEqual([]);
});
