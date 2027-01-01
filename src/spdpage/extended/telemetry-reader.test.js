import { beforeEach, expect, it, vi } from "vitest";

import { forget } from "./ask";
import { opsChange, opsSelection } from "./ops-settings";
import { telemetryReaders } from "./telemetry-reader";

const { askLocal, readApcStatus } = vi.hoisted(() => ({ askLocal: vi.fn(), readApcStatus: vi.fn() }));
vi.mock("spdpage/gaming/local", async (load) => ({ ...(await load()), askLocal }));
vi.mock("widgets/apcups/status", () => ({ readApcStatus }));
const reply = (data, status = 200, headers = {}) => ({ status, body: Buffer.from(JSON.stringify(data)), headers });
const widget = { url: "https://private.example", key: "SECRET", username: "reader", password: "PASSWORD" };
beforeEach(() => {
  forget();
  askLocal.mockReset();
  readApcStatus.mockReset();
});

it("APC reads fixed NIS status and exposes measured units only, not host or estimated watts", async () => {
  readApcStatus.mockResolvedValue({
    STATUS: "ONLINE",
    LOADPCT: "0.0 Percent Load Capacity",
    BCHARGE: "100 Percent",
    TIMELEFT: "20 Minutes",
    LINEV: "231.5 Volts",
    OUTPUTV: "230 Volts",
    NOMPOWER: "600 Watts",
    HOSTNAME: "PRIVATE",
    BATTV: "N/A",
  });
  const data = await telemetryReaders.apcups.read({
    ...widget,
    type: "apcups",
    url: "tcp://local:3551",
    opsDetails: "status,load,battery,runtime,inputVoltage,outputVoltage,nominalPower,batteryVoltage",
  });
  expect(data.sections[0].rows[0].fields).toEqual(
    expect.arrayContaining([
      { label: "load", value: 0, unit: "percent" },
      { label: "runtime", value: 1200, unit: "duration" },
      { label: "nominalPower", value: 600, unit: "watts" },
    ]),
  );
  expect(data.sections[0].rows[0].fields.some((f) => f.label === "batteryVoltage")).toBe(false);
  expect(JSON.stringify(data)).not.toContain("PRIVATE");
  expect(readApcStatus).toHaveBeenCalledWith("tcp://local:3551");
});

it("Pterodactyl exposes configured allocations, counts only present relationships, names opt-in", async () => {
  askLocal.mockResolvedValue(
    reply({
      data: [
        {
          attributes: {
            name: "PRIVATE NODE",
            fqdn: "private.example",
            memory: 2048,
            disk: 10000,
            allocated_resources: { memory: 512, disk: 0 },
            maintenance_mode: false,
            memory_overallocate: -1,
            disk_overallocate: 0,
            relationships: { servers: { data: [] } },
          },
        },
      ],
    }),
  );
  const data = await telemetryReaders.pterodactyl.read({
    ...widget,
    type: "pterodactyl",
    opsDetails: "status,memoryAllocation,diskAllocation,servers,overallocation",
  });
  const row = data.sections[0].rows[0];
  expect(row.fields).toEqual(
    expect.arrayContaining([
      { label: "servers", value: 0, unit: "number" },
      { label: "memoryAllocation", value: 512 * 1024 ** 2, unit: "bytes" },
      { label: "memoryOverallocate", value: "unlimited", unit: "label" },
    ]),
  );
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE NODE|private.example/);
  expect(askLocal).toHaveBeenCalledWith(
    "https://private.example/api/application/nodes?include=servers",
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer SECRET" }) }),
  );
});

it("Frigate uses only stats, no camera names, recordings, device IDs or event content", async () => {
  askLocal.mockResolvedValue(
    reply({
      detection_fps: 0,
      service: { uptime: 20, version: "0.16", storage: { "/private/path": { total: 200, free: 100, used: 100 } } },
      cameras: { "PRIVATE CAMERA": { camera_fps: 10 } },
      detectors: { "PRIVATE DETECTOR": { inference_speed: 0, pid: 42 } },
      gpu_usages: { "PRIVATE GPU": { gpu: "1.5%", mem: "" } },
    }),
  );
  const data = await telemetryReaders.frigate.read({
    ...widget,
    type: "frigate",
    opsDetails: "detectionRate,detectors,storage,gpu",
  });
  expect(data.sections[0].rows[0].fields[0].value).toBe(0);
  expect(data.sections[1].rows[0].fields).toContainEqual({ label: "inference", value: 0, unit: "milliseconds" });
  expect(data.sections[2].rows[0].fields[0].value).toBe(200 * 1024 ** 2);
  expect(data.sections[3].rows[0].fields).toEqual([{ label: "gpu", value: 1.5, unit: "percent" }]);
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE|private\/path|camera_fps|pid/);
  expect(askLocal).toHaveBeenCalledTimes(1);
  expect(askLocal.mock.calls[0][0]).toBe("https://private.example/api/stats");
});

it("Frigate local authentication retries stats with a private session cookie", async () => {
  askLocal.mockImplementation(async (url, opts) =>
    url.endsWith("/api/login")
      ? reply({}, 200, { "set-cookie": ["frigate_token=PRIVATE_COOKIE; HttpOnly"] })
      : opts.headers.Cookie
        ? reply({ detection_fps: 2 })
        : reply({}, 401),
  );
  const data = await telemetryReaders.frigate.read({ ...widget, type: "frigate", opsDetails: "detectionRate" });
  expect(data.sections[0].rows[0].fields[0].value).toBe(2);
  expect(JSON.stringify(data)).not.toContain("PRIVATE_COOKIE");
  expect(askLocal.mock.calls.map(([url]) => url)).toEqual([
    "https://private.example/api/stats",
    "https://private.example/api/login",
    "https://private.example/api/stats",
  ]);
});

it("Moonraker queries only fixed read status projections; no filename, actual zero temperatures allowed", async () => {
  askLocal.mockResolvedValue(
    reply({
      result: {
        status: {
          print_stats: {
            state: "printing",
            filename: "PRIVATE FILE",
            filament_used: 5000,
            info: { current_layer: 0, total_layer: 20 },
          },
          display_status: { progress: 0 },
          extruder: { temperature: 0, target: 200 },
        },
      },
    }),
  );
  const data = await telemetryReaders.moonraker.read({
    ...widget,
    type: "moonraker",
    opsDetails: "status,progress,layers,filamentUsed,nozzle,bed",
  });
  expect(data.sections[0].rows[0].fields).toContainEqual({ label: "filamentUsed", value: 5, unit: "meters" });
  expect(data.sections[0].rows[1].fields[0].value).toBe(0);
  expect(data.sections[0].rows).toHaveLength(2);
  expect(JSON.stringify(data)).not.toContain("PRIVATE FILE");
  const url = new URL(askLocal.mock.calls[0][0]);
  expect(url.pathname).toBe("/printer/objects/query");
  expect(url.searchParams.get("print_stats")).not.toContain("filename");
});

it("OpenDTU suppresses stale power, keeps power limit/reading age, sums actual AC measurements", async () => {
  const measure = (v, u) => ({ v, u });
  askLocal.mockResolvedValue(
    reply({
      inverters: [
        {
          name: "PRIVATE SOLAR",
          serial: "SECRET SERIAL",
          reachable: false,
          producing: false,
          data_age: 300,
          limit_absolute: 800,
          AC: { 0: { Power: measure(0, "W") } },
        },
        {
          reachable: true,
          producing: true,
          AC: { 0: { Power: measure(50, "W") }, 1: { Power: measure(60, "W") } },
          INV: { 0: { YieldDay: measure(0, "Wh"), YieldTotal: measure(23, "kWh") } },
        },
      ],
    }),
  );
  const data = await telemetryReaders.opendtu.read({
    ...widget,
    type: "opendtu",
    opsDetails: "status,power,yield,limit,dataAge,ac",
  });
  expect(data.sections[0].rows[0].fields).toEqual([
    { label: "limit", value: 800, unit: "watts" },
    { label: "dataAge", value: 300, unit: "duration" },
  ]);
  expect(data.sections[0].rows[1].fields).toContainEqual({ label: "power", value: 110, unit: "watts" });
  expect(data.sections[1].rows).toHaveLength(2);
  expect(JSON.stringify(data)).not.toMatch(/PRIVATE SOLAR|SECRET SERIAL/);
});

it("Spoolman respects configured IDs and archived state and does not divide by missing initial weight", async () => {
  askLocal.mockResolvedValue(
    reply([
      { id: 1, archived: true, remaining_weight: 10 },
      {
        id: 2,
        remaining_weight: 0,
        initial_weight: null,
        used_weight: 500,
        filament: { name: "PRIVATE", material: "PLA" },
        location: "PRIVATE PLACE",
      },
      { id: 3, remaining_weight: 100, initial_weight: 200 },
    ]),
  );
  const result = await telemetryReaders.spoolman.read({
    ...widget,
    type: "spoolman",
    opsDetails: "weight,progress",
    spoolIds: [1, 2],
  });
  expect(result.sections[0].rows).toHaveLength(1);
  expect(result.sections[0].rows[0].fields).toContainEqual({ label: "remainingWeight", value: 0, unit: "grams" });
  expect(result.sections[0].rows[0].fields.some(({ label }) => label === "remainingPercent")).toBe(false);
  expect(JSON.stringify(result)).not.toContain("PRIVATE");
});

it("new choices are persisted and names are never enabled by default", () => {
  for (const type of Object.keys(telemetryReaders)) expect(opsSelection(type)).not.toContain("names");
  expect(opsChange("apcups", "status", "status", false)).toBe("none");
});
