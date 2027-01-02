import { beforeEach, expect, it, vi } from "vitest";

import { forget } from "./ask";
import { finalOpsReaders } from "./final-ops-reader";
import { opsChange, opsSelection } from "./ops-settings";

const { askLocal } = vi.hoisted(() => ({ askLocal: vi.fn() }));
vi.mock("spdpage/gaming/local", async (load) => ({ ...(await load()), askLocal }));
const reply = (data, status = 200) => ({ status, body: Buffer.from(JSON.stringify(data)), headers: {} });
const widget = { url: "https://private.example", key: "SECRET-KEY", username: "reader", password: "SECRET-PASS" };
beforeEach(() => {
  forget();
  askLocal.mockReset();
});

it("Pulse uses server aggregate counts, suppresses names and raw attention details", async () => {
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/api/resources/stats")
      ? reply({
          total: 6,
          byType: { agent: 0, vm: 2, "docker-image": 3, "private-name": 1 },
          byStatus: { online: 0, offline: 1, "private-host": 5 },
          bySource: { proxmox: 2 },
        })
      : reply({
          activeAlerts: 0,
          verdicts: { ok: 2, critical: 1 },
          attention: [{ name: "PRIVATE HOST", topReason: "PRIVATE LOG" }],
          dockerHosts: [{ name: "PRIVATE DOCKER" }],
        }),
  );
  const data = await finalOpsReaders.pulse.read({
    ...widget,
    type: "pulse",
    version: 2,
    opsDetails: "pulseTypes,pulseStates,pulseSources,pulseHealth",
  });
  expect(data.sections[0].rows.map((entry) => entry.fields[0])).toEqual(
    expect.arrayContaining([
      { label: "total", value: 6, unit: "number" },
      { label: "agents", value: 0, unit: "number" },
      { label: "dockerResources", value: 3, unit: "number" },
    ]),
  );
  expect(data.sections[3].rows[0].fields[0].value).toBe(0);
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE|private-name|private-host/);
  expect(askLocal.mock.calls.map(([url]) => url)).toEqual([
    "https://private.example/api/resources/stats",
    "https://private.example/api/state/summary",
  ]);
});

it("Pulse legacy reads only returned stats without guessing totals or following endpoint errors", async () => {
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/stats")
      ? reply({}, 404)
      : reply({ resources: [{ name: "PRIVATE" }], stats: { byType: { node: 1 } } }),
  );
  const data = await finalOpsReaders.pulse.read({ ...widget, type: "pulse", version: 1, opsDetails: "pulseTypes" });
  expect(data.sections[0].rows).toEqual([
    { id: "agents", kind: "agents", fields: [{ label: "agents", value: 1, unit: "number" }] },
  ]);
  expect(JSON.stringify(data)).not.toContain("PRIVATE");
  expect(askLocal).toHaveBeenCalledTimes(2);
});

it("Homebridge authenticates server-side and returns counts, never bridge pairing PINs, names, MAC or plugin IDs", async () => {
  askLocal.mockImplementation(async (url, opts) => {
    if (url.endsWith("/auth/login")) return reply({ access_token: "PRIVATE_TOKEN" });
    expect(opts.headers.Authorization).toBe("Bearer PRIVATE_TOKEN");
    if (url.endsWith("/status/homebridge")) return reply({ status: "up" });
    if (url.endsWith("/homebridge-version")) return reply({ updateAvailable: false, latestVersion: "PRIVATE VERSION" });
    if (url.endsWith("/plugins"))
      return reply([
        { name: "private plugin", updateAvailable: true },
        { name: "private plugin2", updateAvailable: false },
      ]);
    return reply([
      {
        status: "ok",
        paired: true,
        name: "PRIVATE BRIDGE",
        pin: "111-11-111",
        username: "AA:BB:CC",
        setupUri: "SECRET URI",
      },
      { status: "down", paired: null },
    ]);
  });
  const data = await finalOpsReaders.homebridge.read({
    ...widget,
    type: "homebridge",
    opsDetails: "bridgeStatus,pluginCounts,childCounts,pairingCounts",
  });
  expect(data.sections[0].rows).toEqual(
    expect.arrayContaining([
      { id: "bridgeUpdate", kind: "bridgeUpdate", fields: [{ label: "bridgeUpdate", value: 0, unit: "number" }] },
    ]),
  );
  expect(data.sections[1].rows[0].fields[0].value).toBe(2);
  expect(data.sections[2].rows.find(({ id }) => id === "down").fields[0].value).toBe(1);
  expect(data.sections[3].rows.find(({ id }) => id === "unknown").fields[0].value).toBe(1);
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE|private plugin|111-11-111|AA:BB:CC|SECRET URI/);
  expect(askLocal.mock.calls.filter(([url]) => url.endsWith("/auth/login"))).toHaveLength(1);
});

it("Homebridge does not mistake a failed child IPC when bridge is down for zero children", async () => {
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/auth/login") ? reply({ access_token: "TOKEN" }) : reply({ status: "down" }),
  );
  const result = await finalOpsReaders.homebridge.read({
    ...widget,
    type: "homebridge",
    opsDetails: "childCounts,pairingCounts",
  });
  expect(result.sections).toEqual([
    { id: "childCounts", error: true },
    { id: "pairingCounts", error: true },
  ]);
  expect(askLocal.mock.calls.some(([url]) => url.endsWith("/child-bridges"))).toBe(false);
});

it("Gotify only reads aggregate counts and discards all private content, URLs and tokens", async () => {
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/message")
      ? reply({
          paging: { next: "https://private.example/secret" },
          messages: [
            {
              title: "SECRET TITLE",
              message: "SECRET MESSAGE",
              extras: { token: "PRIVATE EXTRA" },
              appid: 123456,
              priority: 5,
              date: new Date().toISOString(),
            },
            { appid: 123456, priority: 0, date: new Date().toISOString() },
          ],
        })
      : reply([{ name: "PRIVATE NAME", token: "PRIVATE TOKEN" }]),
  );
  const data = await finalOpsReaders.gotify.read({
    ...widget,
    type: "gotify",
    opsDetails: "applications,clients,messagePage,priorities,messageActivity",
  });
  expect(data.sections[0].rows[0].fields[0].value).toBe(1);
  expect(data.sections[2].rows[0].fields[0].value).toBe(2);
  expect(data.sections[3].rows[0].fields[0].value).toBe(0);
  expect(data.sections[4].rows.find(({ id }) => id === "contributingApps").fields[0].value).toBe(1);
  expect(JSON.stringify(data)).not.toMatch(/SECRET|PRIVATE|private.example|123456/);
  expect(askLocal.mock.calls.filter(([url]) => url.endsWith("/message"))).toHaveLength(1);
  expect(askLocal.mock.calls.every(([, opts]) => opts.headers["X-Gotify-Key"] === "SECRET-KEY")).toBe(true);
});

it("Glances v5 reads only selected anonymous groups and suppresses the compact metric's mount", async () => {
  askLocal.mockImplementation(async (url) =>
    url.endsWith("/cpu")
      ? reply({ data: { total: 99, user: 0, system: 2 } })
      : reply({
          data: [
            { mnt_point: "/private/primary", size: 5, used: 2 },
            { mnt_point: "/private/secondary", device_name: "PRIVATE DEV", size: 100, used: 0, free: 100, percent: 0 },
          ],
        }),
  );
  const result = await finalOpsReaders.glances.read({
    ...widget,
    type: "glances",
    version: 5,
    metric: "fs:/private/primary",
    opsDetails: "cpuBreakdown,filesystem",
  });
  expect(result.sections[0].rows.map((row) => row.fields[0].value)).toEqual([0, 2]);
  expect(result.sections[1].rows).toHaveLength(1);
  expect(result.sections[1].rows[0].fields[0].value).toBe(100);
  expect(JSON.stringify(result)).not.toMatch(/private|PRIVATE/);
  expect(askLocal.mock.calls.map(([url]) => url)).toEqual([
    "https://private.example/api/5/cpu",
    "https://private.example/api/5/fs",
  ]);
});

it("Glances v3/v4 interval conversion is not used for v5; invalid intervals produce no readings", async () => {
  const data = [
    { interface_name: "if1", rx: 100, tx: 200, time_since_update: 2, bytes_recv: 100, bytes_sent: 200 },
    { interface_name: "if2", rx: 42, tx: 64, time_since_update: 0 },
  ];
  askLocal.mockResolvedValue(reply(data));
  const v3 = await finalOpsReaders.glances.read({
    ...widget,
    type: "glances",
    version: 3,
    opsDetails: "networkDetails",
  });
  expect(v3.sections[0].rows[0].fields[0].value).toBe(50);
  expect(v3.sections[0].rows[1].fields).toEqual([]);
  const v5 = await finalOpsReaders.glances.read({
    ...widget,
    type: "glances",
    version: 5,
    opsDetails: "networkDetails",
  });
  expect(v5.sections[0].rows[0].fields[0].value).toBe(100);
});

it("all new additional controls can be disabled persistently", () => {
  for (const type of Object.keys(finalOpsReaders)) expect(opsSelection(type).length).toBeGreaterThan(0);
  expect(opsChange("glances", "cpuBreakdown", "cpuBreakdown", false)).toBe("none");
  expect(opsSelection("pulse", "none")).toEqual([]);
});
