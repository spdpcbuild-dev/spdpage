import { createServer } from "http";
import { afterEach, describe, expect, it } from "vitest";

import { forget } from "./ask";
import { uptimekuma } from "./kuma";
import { kumaData } from "./kuma-data";
import { kumaEnabled, kumaHistoryCount } from "./kuma-settings";

const page = {
  publicGroupList: [
    {
      id: 1,
      name: "LAN",
      monitorList: [
        {
          id: 11,
          name: "NAS",
          type: "http",
          sendUrl: true,
          url: "https://nas.test",
          validCert: true,
          certExpiryDaysRemaining: 3,
          tags: [{ name: "zone", value: "home" }],
        },
        { id: 12, name: "DB", type: "ping", sendUrl: false, url: "https://private.test" },
        { id: 13, name: "No heartbeat" },
      ],
    },
    {
      id: 2,
      name: "WAN",
      monitorList: [
        { id: 21, name: "WAN down" },
        { id: 22, name: "Maintenance" },
        { id: 11, name: "NAS" },
      ],
    },
  ],
  incidents: [
    { id: 1, title: "Current", content: "Investigating", active: true, pin: true },
    { id: 2, title: "Closed", active: false },
  ],
  maintenanceList: [
    {
      id: 7,
      title: "Maintenance",
      active: true,
      status: "under-maintenance",
      timeslotList: [{ startDate: "2027-01-01T10:00:00Z", endDate: "2027-01-01T11:00:00Z" }],
    },
  ],
};
const heartbeat = {
  heartbeatList: {
    11: [
      { status: 1, time: "2027-01-01 10:00:00", ping: 8, msg: "private" },
      { status: 1, ping: 0 },
      { status: 1, ping: 4 },
    ],
    12: [
      { status: 1, ping: 3 },
      { status: 2, ping: null },
    ],
    21: [{ status: 0, ping: null }],
    22: [{ status: 3, ping: 5 }],
    999: [{ status: 1, ping: 123 }],
  },
  uptimeList: { "11_24": 1, "12_24": 0.9, "21_24": 0, "22_24": 0.5, "999_24": 1 },
};
let server;
afterEach(() => {
  forget();
  server?.close();
});

describe("Uptime Kuma public data", () => {
  it("distinguishes all states, deduplicates monitors, handles zero and absent pings, and excludes unpublished heartbeat IDs", () => {
    const data = kumaData(page, heartbeat, { kumaHistoryCount: 2 });
    expect(data.summary).toEqual({ up: 1, down: 1, pending: 1, maintenance: 1, unknown: 1, uptime: 60 });
    expect(data.groups[0].monitors[0]).toMatchObject({
      status: "up",
      currentPing: 4,
      averagePing: 2,
      uptime: 100,
      certificateDays: 3,
      certificateValid: true,
      tags: [{ name: "zone", value: "home" }],
      url: "https://nas.test/",
    });
    expect(data.groups[0].monitors[0].history).toHaveLength(2);
    expect(data.groups[0].monitors[1]).toMatchObject({
      status: "pending",
      currentPing: null,
      averagePing: 3,
      url: null,
    });
    expect(data.groups[0].monitors[2]).toMatchObject({
      status: "unknown",
      currentPing: null,
      averagePing: null,
      uptime: null,
    });
    expect(data.incidents.map(({ title }) => title)).toEqual(["Current"]);
    expect(data.maintenance[0].slots[0].start).toBe("2027-01-01T10:00:00Z");
    expect(JSON.stringify(data)).not.toContain("private");
    expect(JSON.stringify(data)).not.toContain("999");
  });

  it("combines multi-value group and monitor filters without changing page-level notices", () => {
    const data = kumaData(page, heartbeat, { kumaGroups: "Lan, 2", kumaMonitors: "NAS, 21" });
    expect(data.groups.map(({ monitors }) => monitors.map(({ id }) => id))).toEqual([[11], [21, 11]]);
    expect(data.summary).toMatchObject({ up: 1, down: 1, pending: 0, maintenance: 0, unknown: 0 });
    expect(data.incidents).toHaveLength(1);
    expect(kumaData(page, heartbeat, { kumaMonitors: "nomatch" }).summary.uptime).toBeNull();
    expect(kumaData({ publicGroupList: [] }, heartbeat).summary.up).toBe(0);
  });

  it("supports 100 real samples and retains independent controls", () => {
    const h = { heartbeatList: { 11: Array.from({ length: 100 }, (_, i) => ({ status: 1, ping: i })) } };
    expect(kumaData(page, h, { kumaHistoryCount: 100 }).groups[0].monitors[0].history).toHaveLength(100);
    expect(kumaHistoryCount({ kumaHistoryCount: 999 })).toBe(100);
    expect(kumaHistoryCount({})).toBe(30);
    expect(kumaEnabled({ kumaHistory: "false", kumaChart: "true" }, "kumaHistory")).toBe(false);
    expect(kumaEnabled({ kumaHistory: "false", kumaChart: "true" }, "kumaChart")).toBe(true);
    expect(kumaData({ incident: { id: 9, title: "Legacy" } }, heartbeat).incidents).toHaveLength(1);
  });

  it("fetches only the configured public status page and heartbeat endpoints with GET and no private credentials", async () => {
    const seen = [];
    server = createServer((req, res) => {
      seen.push({ url: req.url, method: req.method, authorization: req.headers.authorization });
      res.end(
        JSON.stringify(
          req.url.includes("heartbeat")
            ? heartbeat
            : req.url.endsWith("incident-history")
              ? { incidents: [{ title: "Resolved", active: false }] }
              : page,
        ),
      );
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const widget = { url: `http://127.0.0.1:${server.address().port}`, slug: "my-public", kumaMonitors: "11" };
    const data = await uptimekuma.read(widget);
    expect(data.summary.up).toBe(1);
    expect(seen).toEqual([
      { url: "/api/status-page/my-public", method: "GET", authorization: undefined },
      { url: "/api/status-page/heartbeat/my-public", method: "GET", authorization: undefined },
    ]);
    const withHistory = await uptimekuma.read({ ...widget, kumaIncidentHistory: true });
    expect(withHistory.incidentHistory[0]).toMatchObject({ title: "Resolved", active: false });
    expect(seen.at(-1)).toEqual({
      url: "/api/status-page/my-public/incident-history",
      method: "GET",
      authorization: undefined,
    });
  });
});
